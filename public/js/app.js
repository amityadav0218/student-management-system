import { api, ApiError } from './api.js';
import {
  validateStudentForm,
  validateCourseForm,
  validateDepartmentForm,
  validateEnrollmentForm,
  applyFieldErrors,
  clearFieldErrors,
} from './validation.js';
import {
  renderStudentForm,
  renderCourseForm,
  renderDepartmentForm,
  renderEnrollmentForm,
  readFormData,
} from './forms.js';
import {
  escapeHtml,
  formatCurrency,
  formatDateTime,
  statusBadge,
  showToast,
  updateSortHeaders,
  renderPagination,
  openConfirmModal,
} from './ui.js';

const VIEW_META = {
  dashboard: {
    title: 'Academic Overview',
    subtitle: 'Real-time institutional metrics, relational integrity, and academic records',
    cta: '+ New Student',
    ctaEntity: 'students',
  },
  students: {
    title: 'Student Directory',
    subtitle: 'Manage student profiles, guardians, departments, and GPA standing',
    cta: '+ New Student',
    ctaEntity: 'students',
  },
  courses: {
    title: 'Course Catalog',
    subtitle: 'Manage course offerings, credits, levels, and seat capacities',
    cta: '+ New Course',
    ctaEntity: 'courses',
  },
  departments: {
    title: 'Academic Departments',
    subtitle: 'Manage departments, leadership, and budget allocations',
    cta: '+ New Department',
    ctaEntity: 'departments',
  },
  enrollments: {
    title: 'Course Enrollments',
    subtitle: 'Manage student registrations, term grades, and capacity enforcement',
    cta: '+ New Enrollment',
    ctaEntity: 'enrollments',
  },
  audit: {
    title: 'Enterprise Audit Trail',
    subtitle: 'Immutable log of create, update, and delete transactions',
    cta: null,
    ctaEntity: null,
  },
};

const state = {
  activeView: 'dashboard',
  options: {
    departments: [],
    students: [],
    courses: [],
  },
  queries: {
    students: { page: 1, limit: 10, sortBy: 'created_at', sortDir: 'DESC', search: '', department_id: '', status: '', enrollment_year: '', minGpa: '', maxGpa: '' },
    courses: { page: 1, limit: 10, sortBy: 'code', sortDir: 'ASC', search: '', department_id: '', level: '', is_active: '' },
    departments: { page: 1, limit: 10, sortBy: 'name', sortDir: 'ASC', search: '' },
    enrollments: { page: 1, limit: 10, sortBy: 'academic_year', sortDir: 'DESC', search: '', department_id: '', semester: '', academic_year: '', status: '' },
    audit: { page: 1, limit: 15, sortBy: 'created_at', sortDir: 'DESC', search: '', entity_type: '', action: '' },
  },
  modal: {
    entity: null,
    mode: 'create',
    recordId: null,
  },
};

function debounce(fn, delay = 260) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function setGlobalAlert(message = '') {
  const banner = document.getElementById('global-alert');
  if (!message) {
    banner.classList.add('hidden');
    banner.textContent = '';
    return;
  }
  banner.textContent = message;
  banner.classList.remove('hidden');
}

async function checkHealthAndStatus() {
  const pill = document.getElementById('db-status-pill');
  const text = document.getElementById('db-status-text');
  try {
    await api.health();
    pill.classList.remove('offline');
    pill.classList.add('online');
    text.textContent = 'API & Server Ready';
  } catch {
    pill.classList.remove('online');
    pill.classList.add('offline');
    text.textContent = 'Server Offline';
  }
}

async function refreshDropdownOptions() {
  try {
    const [deptsRes, studentsRes, coursesRes] = await Promise.all([
      api.departments.options(),
      api.students.options(),
      api.courses.options(),
    ]);
    state.options.departments = deptsRes.data || [];
    state.options.students = studentsRes.data || [];
    state.options.courses = coursesRes.data || [];
    populateDepartmentFilters();
  } catch {
    // Handled gracefully by active view loader
  }
}

function populateDepartmentFilters() {
  const filterIds = ['students-filter-dept', 'courses-filter-dept', 'enrollments-filter-dept'];
  filterIds.forEach((id) => {
    const select = document.getElementById(id);
    if (!select) return;
    const prev = select.value;
    select.innerHTML =
      '<option value="">All Departments</option>' +
      state.options.departments
        .map((d) => `<option value="${d.id}">${escapeHtml(d.code)} — ${escapeHtml(d.name)}</option>`)
        .join('');
    select.value = prev;
  });
}

async function loadDashboard() {
  try {
    const res = await api.dashboard();
    setGlobalAlert('');
    const { kpis, departmentBreakdown, statusBreakdown, recentAudit } = res.data;

    document.getElementById('dashboard-kpis').innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">Total Students</div>
        <div class="kpi-value">${kpis.total_students}</div>
        <div class="kpi-meta">${kpis.active_students} currently active</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Average GPA</div>
        <div class="kpi-value">${Number(kpis.average_gpa || 0).toFixed(2)}</div>
        <div class="kpi-meta">Across all enrolled cohorts</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Courses Offered</div>
        <div class="kpi-value">${kpis.total_courses}</div>
        <div class="kpi-meta">${kpis.active_courses} active across ${kpis.total_departments} depts</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Enrollments</div>
        <div class="kpi-value">${kpis.total_enrollments}</div>
        <div class="kpi-meta">${kpis.active_enrollments} active this term</div>
      </div>
    `;

    const maxStudents = Math.max(1, ...departmentBreakdown.map((d) => d.student_count));
    document.getElementById('dashboard-dept-breakdown').innerHTML = departmentBreakdown.length
      ? departmentBreakdown
          .map((d) => {
            const pct = Math.round((d.student_count / maxStudents) * 100);
            return `
              <div class="breakdown-item">
                <div class="breakdown-row">
                  <span><strong>${escapeHtml(d.code)}</strong> — ${escapeHtml(d.name)}</span>
                  <span class="mono">${d.student_count} students · ${d.course_count} courses · Avg GPA ${Number(d.avg_gpa || 0).toFixed(2)}</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width: ${pct}%"></div>
                </div>
              </div>
            `;
          })
          .join('')
      : '<p class="empty-state">No department data available.</p>';

    document.getElementById('dashboard-status-breakdown').innerHTML = statusBreakdown.length
      ? statusBreakdown
          .map(
            (s) => `
            <div class="status-tile">
              <div>${statusBadge(s.status)}</div>
              <div class="status-tile-count">${s.count}</div>
            </div>
          `
          )
          .join('')
      : '<p class="empty-state">No student records yet.</p>';

    document.getElementById('dashboard-audit-tbody').innerHTML = recentAudit.length
      ? recentAudit
          .map(
            (log) => `
            <tr>
              <td class="mono">${formatDateTime(log.created_at)}</td>
              <td><span class="badge badge-neutral">${escapeHtml(log.entity_type)}</span></td>
              <td>${statusBadge(log.action)}</td>
              <td>${escapeHtml(log.summary)}</td>
            </tr>
          `
          )
          .join('')
      : '<tr><td colspan="4" class="empty-state">No audit activity recorded yet.</td></tr>';
  } catch (err) {
    setGlobalAlert(`Database connection error: ${err.message}. Verify MySQL is running and run "npm run db:init".`);
  }
}

async function loadStudents() {
  const q = state.queries.students;
  const res = await api.students.list(q);
  const tbody = document.getElementById('students-tbody');

  updateSortHeaders('students-table', res.meta.sortBy, res.meta.sortDir);

  if (!res.data.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No students match the current search and filters.</td></tr>';
  } else {
    tbody.innerHTML = res.data
      .map(
        (s) => `
        <tr>
          <td class="mono">${escapeHtml(s.student_number)}</td>
          <td><strong>${escapeHtml(s.first_name)} ${escapeHtml(s.last_name)}</strong></td>
          <td>${escapeHtml(s.email)}</td>
          <td><span class="badge badge-neutral">${escapeHtml(s.department_code)}</span> ${escapeHtml(s.department_name)}</td>
          <td class="mono">${s.enrollment_year}</td>
          <td class="mono"><strong>${Number(s.gpa).toFixed(2)}</strong></td>
          <td>${statusBadge(s.status)}</td>
          <td class="text-right">
            <div class="row-actions">
              <button class="btn btn-ghost btn-sm" data-action="view" data-entity="students" data-id="${s.id}">View</button>
              <button class="btn btn-secondary btn-sm" data-action="edit" data-entity="students" data-id="${s.id}">Edit</button>
              <button class="btn btn-danger btn-sm" data-action="delete" data-entity="students" data-id="${s.id}" data-label="${escapeHtml(s.student_number)}">Delete</button>
            </div>
          </td>
        </tr>
      `
      )
      .join('');
  }

  renderPagination('students-pagination', res.meta, (page) => {
    state.queries.students.page = page;
    loadStudents();
  });
}

async function loadCourses() {
  const res = await api.courses.list(state.queries.courses);
  const tbody = document.getElementById('courses-tbody');

  updateSortHeaders('courses-table', res.meta.sortBy, res.meta.sortDir);

  if (!res.data.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No courses match the current filters.</td></tr>';
  } else {
    tbody.innerHTML = res.data
      .map(
        (c) => `
        <tr>
          <td class="mono"><strong>${escapeHtml(c.code)}</strong></td>
          <td>${escapeHtml(c.title)}</td>
          <td><span class="badge badge-neutral">${escapeHtml(c.department_code)}</span> ${escapeHtml(c.department_name)}</td>
          <td>${escapeHtml(c.level)}</td>
          <td class="mono">${c.credits}</td>
          <td class="mono">${c.enrolled_count} / ${c.max_capacity}</td>
          <td>${c.is_active ? '<span class="badge badge-success">Active</span>' : '<span class="badge badge-neutral">Inactive</span>'}</td>
          <td class="text-right">
            <div class="row-actions">
              <button class="btn btn-secondary btn-sm" data-action="edit" data-entity="courses" data-id="${c.id}">Edit</button>
              <button class="btn btn-danger btn-sm" data-action="delete" data-entity="courses" data-id="${c.id}" data-label="${escapeHtml(c.code)}">Delete</button>
            </div>
          </td>
        </tr>
      `
      )
      .join('');
  }

  renderPagination('courses-pagination', res.meta, (page) => {
    state.queries.courses.page = page;
    loadCourses();
  });
}

async function loadDepartments() {
  const res = await api.departments.list(state.queries.departments);
  const tbody = document.getElementById('departments-tbody');

  updateSortHeaders('departments-table', res.meta.sortBy, res.meta.sortDir);

  if (!res.data.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No departments found.</td></tr>';
  } else {
    tbody.innerHTML = res.data
      .map(
        (d) => `
        <tr>
          <td class="mono"><strong>${escapeHtml(d.code)}</strong></td>
          <td>${escapeHtml(d.name)}</td>
          <td>${escapeHtml(d.head_of_department)}</td>
          <td>${escapeHtml(d.building)}</td>
          <td class="mono">${formatCurrency(d.budget)}</td>
          <td class="mono">${d.student_count}</td>
          <td class="mono">${d.course_count}</td>
          <td class="text-right">
            <div class="row-actions">
              <button class="btn btn-secondary btn-sm" data-action="edit" data-entity="departments" data-id="${d.id}">Edit</button>
              <button class="btn btn-danger btn-sm" data-action="delete" data-entity="departments" data-id="${d.id}" data-label="${escapeHtml(d.name)}">Delete</button>
            </div>
          </td>
        </tr>
      `
      )
      .join('');
  }

  renderPagination('departments-pagination', res.meta, (page) => {
    state.queries.departments.page = page;
    loadDepartments();
  });
}

async function loadEnrollments() {
  const res = await api.enrollments.list(state.queries.enrollments);
  const tbody = document.getElementById('enrollments-tbody');

  updateSortHeaders('enrollments-table', res.meta.sortBy, res.meta.sortDir);

  if (!res.data.length) {
    tbody.innerHTML = '<tr><td colspan="9" class="empty-state">No enrollments match the current filters.</td></tr>';
  } else {
    tbody.innerHTML = res.data
      .map(
        (e) => `
        <tr>
          <td class="mono">${escapeHtml(e.student_number)}</td>
          <td>${escapeHtml(e.student_name)}</td>
          <td><span class="mono"><strong>${escapeHtml(e.course_code)}</strong></span> — ${escapeHtml(e.course_title)}</td>
          <td>${escapeHtml(e.semester)}</td>
          <td class="mono">${e.academic_year}</td>
          <td>${statusBadge(e.status)}</td>
          <td class="mono"><strong>${escapeHtml(e.grade)}</strong></td>
          <td class="mono">${escapeHtml(e.enrolled_at)}</td>
          <td class="text-right">
            <div class="row-actions">
              <button class="btn btn-secondary btn-sm" data-action="edit" data-entity="enrollments" data-id="${e.id}">Edit</button>
              <button class="btn btn-danger btn-sm" data-action="delete" data-entity="enrollments" data-id="${e.id}" data-label="${escapeHtml(e.student_number)} (${escapeHtml(e.course_code)})">Delete</button>
            </div>
          </td>
        </tr>
      `
      )
      .join('');
  }

  renderPagination('enrollments-pagination', res.meta, (page) => {
    state.queries.enrollments.page = page;
    loadEnrollments();
  });
}

async function loadAuditLogs() {
  const res = await api.auditLogs.list(state.queries.audit);
  const tbody = document.getElementById('audit-tbody');

  updateSortHeaders('audit-table', res.meta.sortBy, res.meta.sortDir);

  if (!res.data.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No audit logs found.</td></tr>';
  } else {
    tbody.innerHTML = res.data
      .map(
        (l) => `
        <tr>
          <td class="mono">${formatDateTime(l.created_at)}</td>
          <td><span class="badge badge-neutral">${escapeHtml(l.entity_type)}</span></td>
          <td class="mono">#${l.entity_id}</td>
          <td>${statusBadge(l.action)}</td>
          <td>${escapeHtml(l.summary)}</td>
        </tr>
      `
      )
      .join('');
  }

  renderPagination('audit-pagination', res.meta, (page) => {
    state.queries.audit.page = page;
    loadAuditLogs();
  });
}

async function loadActiveView() {
  try {
    setGlobalAlert('');
    if (state.activeView === 'dashboard') await loadDashboard();
    if (state.activeView === 'students') await loadStudents();
    if (state.activeView === 'courses') await loadCourses();
    if (state.activeView === 'departments') await loadDepartments();
    if (state.activeView === 'enrollments') await loadEnrollments();
    if (state.activeView === 'audit') await loadAuditLogs();
  } catch (err) {
    setGlobalAlert(`Unable to load data: ${err.message}`);
  }
}

function switchView(view) {
  state.activeView = view;
  document.querySelectorAll('#sidebar-nav .nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });
  document.querySelectorAll('.view-section').forEach((sec) => {
    sec.classList.toggle('active', sec.id === `view-${view}`);
  });

  const meta = VIEW_META[view];
  document.getElementById('page-title').textContent = meta.title;
  document.getElementById('page-subtitle').textContent = meta.subtitle;

  const ctaBtn = document.getElementById('primary-create-btn');
  if (meta.cta) {
    ctaBtn.textContent = meta.cta;
    ctaBtn.classList.remove('hidden');
  } else {
    ctaBtn.classList.add('hidden');
  }

  loadActiveView();
}

function validateEntityData(entity, data) {
  if (entity === 'students') return validateStudentForm(data);
  if (entity === 'courses') return validateCourseForm(data);
  if (entity === 'departments') return validateDepartmentForm(data);
  return validateEnrollmentForm(data);
}

async function openFormModal(entity, mode = 'create', id = null) {
  state.modal = { entity, mode, recordId: id };
  const modal = document.getElementById('form-modal');
  const titleEl = document.getElementById('form-modal-title');
  const fieldsEl = document.getElementById('entity-form-fields');
  const serverErrEl = document.getElementById('form-server-error');
  const formEl = document.getElementById('entity-form');

  serverErrEl.classList.add('hidden');
  serverErrEl.textContent = '';

  const entityLabels = {
    students: 'Student',
    courses: 'Course',
    departments: 'Department',
    enrollments: 'Enrollment',
  };

  titleEl.textContent = `${mode === 'edit' ? 'Edit' : 'Create'} ${entityLabels[entity]}`;

  let record = {};
  if (mode === 'edit' && id) {
    try {
      const res = await api[entity].get(id);
      record = res.data || {};
    } catch (err) {
      showToast(err.message, 'error');
      return;
    }
  }

  await refreshDropdownOptions();

  if (entity === 'students') {
    fieldsEl.innerHTML = renderStudentForm(record, state.options.departments);
  } else if (entity === 'courses') {
    fieldsEl.innerHTML = renderCourseForm(record, state.options.departments);
  } else if (entity === 'departments') {
    fieldsEl.innerHTML = renderDepartmentForm(record);
  } else {
    fieldsEl.innerHTML = renderEnrollmentForm(record, state.options.students, state.options.courses);
  }

  clearFieldErrors(formEl);

  // Live per-field validation after interaction
  formEl.querySelectorAll('.form-control').forEach((input) => {
    input.addEventListener('blur', () => {
      const data = readFormData(formEl, entity);
      const errors = validateEntityData(entity, data);
      const field = input.dataset.field;
      const errEl = formEl.querySelector(`[data-error-for="${field}"]`);
      if (errors[field]) {
        input.classList.add('is-invalid');
        if (errEl) errEl.textContent = errors[field];
      } else {
        input.classList.remove('is-invalid');
        if (errEl) errEl.textContent = '';
      }
    });
  });

  modal.classList.remove('hidden');
}

function closeFormModal() {
  document.getElementById('form-modal').classList.add('hidden');
}

async function handleFormSubmit(event) {
  event.preventDefault();
  const formEl = event.currentTarget;
  const serverErrEl = document.getElementById('form-server-error');
  const submitBtn = document.getElementById('form-modal-submit');
  const { entity, mode, recordId } = state.modal;

  serverErrEl.classList.add('hidden');
  serverErrEl.textContent = '';

  const payload = readFormData(formEl, entity);
  const clientErrors = validateEntityData(entity, payload);
  if (Object.keys(clientErrors).length > 0) {
    applyFieldErrors(formEl, clientErrors);
    serverErrEl.textContent = 'Please correct the highlighted validation errors before saving.';
    serverErrEl.classList.remove('hidden');
    return;
  }

  clearFieldErrors(formEl);
  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving...';

  try {
    if (mode === 'edit' && recordId) {
      await api[entity].update(recordId, payload);
      showToast('Record updated successfully.', 'success');
    } else {
      await api[entity].create(payload);
      showToast('Record created successfully.', 'success');
    }

    closeFormModal();
    await refreshDropdownOptions();
    await loadActiveView();
  } catch (err) {
    if (err instanceof ApiError && err.fieldErrors) {
      applyFieldErrors(formEl, err.fieldErrors);
    }
    serverErrEl.textContent = err.message;
    serverErrEl.classList.remove('hidden');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Save Record';
  }
}

async function openStudentDetailModal(id) {
  try {
    const res = await api.students.get(id);
    const s = res.data;
    const g = s.guardian;

    const enrollmentsHtml = s.enrollments?.length
      ? `
        <table class="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Course</th>
              <th>Term</th>
              <th>Credits</th>
              <th>Status</th>
              <th>Grade</th>
            </tr>
          </thead>
          <tbody>
            ${s.enrollments
              .map(
                (e) => `
              <tr>
                <td class="mono">${escapeHtml(e.course_code)}</td>
                <td>${escapeHtml(e.course_title)}</td>
                <td>${escapeHtml(e.semester)} ${e.academic_year}</td>
                <td class="mono">${e.credits}</td>
                <td>${statusBadge(e.status)}</td>
                <td class="mono"><strong>${escapeHtml(e.grade)}</strong></td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      `
      : '<p class="empty-state">No course enrollments recorded for this student.</p>';

    document.getElementById('detail-modal-title').textContent = `${s.first_name} ${s.last_name} (${s.student_number})`;
    document.getElementById('detail-modal-body').innerHTML = `
      <div class="detail-grid">
        <div><div class="detail-item-label">Department</div><div class="detail-item-value">${escapeHtml(s.department_code)} — ${escapeHtml(s.department_name)}</div></div>
        <div><div class="detail-item-label">Academic Status</div><div class="detail-item-value">${statusBadge(s.status)}</div></div>
        <div><div class="detail-item-label">Email</div><div class="detail-item-value">${escapeHtml(s.email)}</div></div>
        <div><div class="detail-item-label">Phone</div><div class="detail-item-value">${escapeHtml(s.phone)}</div></div>
        <div><div class="detail-item-label">Date of Birth</div><div class="detail-item-value mono">${escapeHtml(s.date_of_birth)}</div></div>
        <div><div class="detail-item-label">Cumulative GPA</div><div class="detail-item-value mono"><strong>${Number(s.gpa).toFixed(2)}</strong></div></div>
        <div><div class="detail-item-label">Enrollment Year</div><div class="detail-item-value mono">${s.enrollment_year}</div></div>
        <div><div class="detail-item-label">Address</div><div class="detail-item-value">${escapeHtml(s.address || '—')}</div></div>
        <div><div class="detail-item-label">Primary Guardian</div><div class="detail-item-value">${g ? `${escapeHtml(g.full_name)} (${escapeHtml(g.relationship)})` : '—'}</div></div>
        <div><div class="detail-item-label">Guardian Contact</div><div class="detail-item-value">${g ? `${escapeHtml(g.phone)}${g.email ? ` · ${escapeHtml(g.email)}` : ''}` : '—'}</div></div>
      </div>
      <h3 style="margin: 12px 0 8px; font-size: 0.95rem;">Enrollment Transcript</h3>
      <div class="table-wrap">${enrollmentsHtml}</div>
    `;

    document.getElementById('detail-modal').classList.remove('hidden');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleDelete(entity, id, label) {
  const confirmed = await openConfirmModal({
    title: 'Confirm Deletion',
    message: `Are you sure you want to permanently delete "${label}"? Relational integrity constraints will block deletion if dependent records exist.`,
  });
  if (!confirmed) return;

  try {
    await api[entity].remove(id);
    showToast(`Deleted "${label}" successfully.`, 'success');
    await refreshDropdownOptions();
    await loadActiveView();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function wireTableSorting(tableId, entityKey, loaderFn) {
  const table = document.getElementById(tableId);
  if (!table) return;

  table.querySelectorAll('th.sortable').forEach((th) => {
    th.addEventListener('click', () => {
      const sortKey = th.dataset.sort;
      const q = state.queries[entityKey];
      if (q.sortBy === sortKey) {
        q.sortDir = q.sortDir === 'ASC' ? 'DESC' : 'ASC';
      } else {
        q.sortBy = sortKey;
        q.sortDir = 'ASC';
      }
      q.page = 1;
      loaderFn();
    });
  });
}

function wireToolbarEvents() {
  // Students filters
  document.getElementById('students-search').addEventListener(
    'input',
    debounce((e) => {
      state.queries.students.search = e.target.value;
      state.queries.students.page = 1;
      loadStudents();
    })
  );
  ['students-filter-dept', 'students-filter-status', 'students-filter-year', 'students-filter-min-gpa', 'students-filter-max-gpa'].forEach((id) => {
    const keyMap = {
      'students-filter-dept': 'department_id',
      'students-filter-status': 'status',
      'students-filter-year': 'enrollment_year',
      'students-filter-min-gpa': 'minGpa',
      'students-filter-max-gpa': 'maxGpa',
    };
    document.getElementById(id).addEventListener('change', (e) => {
      state.queries.students[keyMap[id]] = e.target.value;
      state.queries.students.page = 1;
      loadStudents();
    });
  });
  document.getElementById('students-reset-filters').addEventListener('click', () => {
    Object.assign(state.queries.students, { page: 1, search: '', department_id: '', status: '', enrollment_year: '', minGpa: '', maxGpa: '' });
    ['students-search', 'students-filter-dept', 'students-filter-status', 'students-filter-year', 'students-filter-min-gpa', 'students-filter-max-gpa'].forEach((id) => {
      document.getElementById(id).value = '';
    });
    loadStudents();
  });

  // Courses filters
  document.getElementById('courses-search').addEventListener(
    'input',
    debounce((e) => {
      state.queries.courses.search = e.target.value;
      state.queries.courses.page = 1;
      loadCourses();
    })
  );
  ['courses-filter-dept', 'courses-filter-level', 'courses-filter-active'].forEach((id) => {
    const keyMap = {
      'courses-filter-dept': 'department_id',
      'courses-filter-level': 'level',
      'courses-filter-active': 'is_active',
    };
    document.getElementById(id).addEventListener('change', (e) => {
      state.queries.courses[keyMap[id]] = e.target.value;
      state.queries.courses.page = 1;
      loadCourses();
    });
  });
  document.getElementById('courses-reset-filters').addEventListener('click', () => {
    Object.assign(state.queries.courses, { page: 1, search: '', department_id: '', level: '', is_active: '' });
    ['courses-search', 'courses-filter-dept', 'courses-filter-level', 'courses-filter-active'].forEach((id) => {
      document.getElementById(id).value = '';
    });
    loadCourses();
  });

  // Departments filters
  document.getElementById('departments-search').addEventListener(
    'input',
    debounce((e) => {
      state.queries.departments.search = e.target.value;
      state.queries.departments.page = 1;
      loadDepartments();
    })
  );
  document.getElementById('departments-reset-filters').addEventListener('click', () => {
    state.queries.departments.search = '';
    state.queries.departments.page = 1;
    document.getElementById('departments-search').value = '';
    loadDepartments();
  });

  // Enrollments filters
  document.getElementById('enrollments-search').addEventListener(
    'input',
    debounce((e) => {
      state.queries.enrollments.search = e.target.value;
      state.queries.enrollments.page = 1;
      loadEnrollments();
    })
  );
  ['enrollments-filter-dept', 'enrollments-filter-semester', 'enrollments-filter-year', 'enrollments-filter-status'].forEach((id) => {
    const keyMap = {
      'enrollments-filter-dept': 'department_id',
      'enrollments-filter-semester': 'semester',
      'enrollments-filter-year': 'academic_year',
      'enrollments-filter-status': 'status',
    };
    document.getElementById(id).addEventListener('change', (e) => {
      state.queries.enrollments[keyMap[id]] = e.target.value;
      state.queries.enrollments.page = 1;
      loadEnrollments();
    });
  });
  document.getElementById('enrollments-reset-filters').addEventListener('click', () => {
    Object.assign(state.queries.enrollments, { page: 1, search: '', department_id: '', semester: '', academic_year: '', status: '' });
    ['enrollments-search', 'enrollments-filter-dept', 'enrollments-filter-semester', 'enrollments-filter-year', 'enrollments-filter-status'].forEach((id) => {
      document.getElementById(id).value = '';
    });
    loadEnrollments();
  });

  // Audit filters
  document.getElementById('audit-search').addEventListener(
    'input',
    debounce((e) => {
      state.queries.audit.search = e.target.value;
      state.queries.audit.page = 1;
      loadAuditLogs();
    })
  );
  ['audit-filter-entity', 'audit-filter-action'].forEach((id) => {
    const key = id === 'audit-filter-entity' ? 'entity_type' : 'action';
    document.getElementById(id).addEventListener('change', (e) => {
      state.queries.audit[key] = e.target.value;
      state.queries.audit.page = 1;
      loadAuditLogs();
    });
  });
  document.getElementById('audit-reset-filters').addEventListener('click', () => {
    Object.assign(state.queries.audit, { page: 1, search: '', entity_type: '', action: '' });
    ['audit-search', 'audit-filter-entity', 'audit-filter-action'].forEach((id) => {
      document.getElementById(id).value = '';
    });
    loadAuditLogs();
  });
}

function init() {
  // Navigation
  document.querySelectorAll('#sidebar-nav .nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.getElementById('view-all-audit-btn').addEventListener('click', () => switchView('audit'));
  document.getElementById('refresh-btn').addEventListener('click', async () => {
    await refreshDropdownOptions();
    await loadActiveView();
    showToast('Data refreshed.', 'info');
  });

  document.getElementById('primary-create-btn').addEventListener('click', () => {
    const entity = VIEW_META[state.activeView]?.ctaEntity || 'students';
    openFormModal(entity, 'create');
  });

  // Table action delegation (View / Edit / Delete)
  document.querySelector('.content-area').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const { action, entity, id, label } = btn.dataset;
    const numId = Number(id);
    if (action === 'view' && entity === 'students') {
      openStudentDetailModal(numId);
    } else if (action === 'edit') {
      openFormModal(entity, 'edit', numId);
    } else if (action === 'delete') {
      handleDelete(entity, numId, label || `#${numId}`);
    }
  });

  // Modal wiring
  document.getElementById('form-modal-close').addEventListener('click', closeFormModal);
  document.getElementById('form-modal-cancel').addEventListener('click', closeFormModal);
  document.getElementById('entity-form').addEventListener('submit', handleFormSubmit);

  const closeDetail = () => document.getElementById('detail-modal').classList.add('hidden');
  document.getElementById('detail-modal-close').addEventListener('click', closeDetail);
  document.getElementById('detail-modal-done').addEventListener('click', closeDetail);

  // Sorting & Filters
  wireTableSorting('students-table', 'students', loadStudents);
  wireTableSorting('courses-table', 'courses', loadCourses);
  wireTableSorting('departments-table', 'departments', loadDepartments);
  wireTableSorting('enrollments-table', 'enrollments', loadEnrollments);
  wireTableSorting('audit-table', 'audit', loadAuditLogs);
  wireToolbarEvents();

  checkHealthAndStatus();
  refreshDropdownOptions();
  loadActiveView();
}

document.addEventListener('DOMContentLoaded', init);
