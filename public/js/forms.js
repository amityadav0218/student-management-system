import { escapeHtml } from './ui.js';

function textInput({ field, label, value = '', type = 'text', required = false, placeholder = '', full = false, min = '', max = '', step = '' }) {
  const attrs = [
    `type="${type}"`,
    `data-field="${field}"`,
    `id="field-${field.replace('.', '-')}"`,
    `class="form-control"`,
    `value="${escapeHtml(value)}"`,
    placeholder ? `placeholder="${escapeHtml(placeholder)}"` : '',
    required ? 'required' : '',
    min !== '' ? `min="${min}"` : '',
    max !== '' ? `max="${max}"` : '',
    step !== '' ? `step="${step}"` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return `
    <div class="form-group ${full ? 'full-width' : ''}">
      <label for="field-${field.replace('.', '-')}">${escapeHtml(label)} ${required ? '<span class="req-star">*</span>' : ''}</label>
      <input ${attrs} />
      <div class="field-error" data-error-for="${field}"></div>
    </div>
  `;
}

function selectInput({ field, label, value = '', options = [], required = false, full = false }) {
  const optsHtml = options
    .map((opt) => {
      const optVal = typeof opt === 'object' ? opt.value : opt;
      const optLabel = typeof opt === 'object' ? opt.label : opt;
      const selected = String(optVal) === String(value) ? 'selected' : '';
      return `<option value="${escapeHtml(optVal)}" ${selected}>${escapeHtml(optLabel)}</option>`;
    })
    .join('');

  return `
    <div class="form-group ${full ? 'full-width' : ''}">
      <label for="field-${field.replace('.', '-')}">${escapeHtml(label)} ${required ? '<span class="req-star">*</span>' : ''}</label>
      <select class="form-control" data-field="${field}" id="field-${field.replace('.', '-')}" ${required ? 'required' : ''}>
        ${optsHtml}
      </select>
      <div class="field-error" data-error-for="${field}"></div>
    </div>
  `;
}

export function renderStudentForm(record = {}, departments = []) {
  const g = record.guardian || {};
  const deptOpts = [
    { value: '', label: 'Select department...' },
    ...departments.map((d) => ({ value: d.id, label: `${d.code} — ${d.name}` })),
  ];

  return `
    <div class="form-grid">
      ${textInput({ field: 'student_number', label: 'Student ID', value: record.student_number || '', required: true, placeholder: 'STU-2026-009' })}
      ${selectInput({ field: 'department_id', label: 'Department', value: record.department_id || '', options: deptOpts, required: true })}
      ${textInput({ field: 'first_name', label: 'First Name', value: record.first_name || '', required: true })}
      ${textInput({ field: 'last_name', label: 'Last Name', value: record.last_name || '', required: true })}
      ${textInput({ field: 'email', label: 'University Email', type: 'email', value: record.email || '', required: true, placeholder: 'name@university.edu' })}
      ${textInput({ field: 'phone', label: 'Phone Number', value: record.phone || '', required: true, placeholder: '+1-555-0199' })}
      ${textInput({ field: 'date_of_birth', label: 'Date of Birth', type: 'date', value: record.date_of_birth || '', required: true })}
      ${selectInput({ field: 'gender', label: 'Gender', value: record.gender || 'Prefer Not to Say', options: ['Male', 'Female', 'Non-Binary', 'Prefer Not to Say'], required: true })}
      ${textInput({ field: 'enrollment_year', label: 'Enrollment Year', type: 'number', value: record.enrollment_year || new Date().getFullYear(), required: true, min: 1990, max: 2100 })}
      ${selectInput({ field: 'status', label: 'Academic Status', value: record.status || 'Active', options: ['Active', 'On Leave', 'Graduated', 'Suspended'], required: true })}
      ${textInput({ field: 'gpa', label: 'Cumulative GPA (0.00 - 4.00)', type: 'number', value: record.gpa ?? '0.00', required: true, min: 0, max: 4, step: '0.01' })}
      ${textInput({ field: 'address', label: 'Residential Address', value: record.address || '', full: true, placeholder: 'Street, City, Postal Code' })}

      <div class="form-section-title">Primary Guardian / Emergency Contact (Optional)</div>
      ${textInput({ field: 'guardian.full_name', label: 'Guardian Full Name', value: g.full_name || '' })}
      ${selectInput({ field: 'guardian.relationship', label: 'Relationship', value: g.relationship || 'Parent', options: ['Parent', 'Legal Guardian', 'Spouse', 'Sibling', 'Other'] })}
      ${textInput({ field: 'guardian.phone', label: 'Guardian Phone', value: g.phone || '', placeholder: '+1-555-0299' })}
      ${textInput({ field: 'guardian.email', label: 'Guardian Email', type: 'email', value: g.email || '' })}
    </div>
  `;
}

export function renderCourseForm(record = {}, departments = []) {
  const deptOpts = [
    { value: '', label: 'Select department...' },
    ...departments.map((d) => ({ value: d.id, label: `${d.code} — ${d.name}` })),
  ];

  return `
    <div class="form-grid">
      ${selectInput({ field: 'department_id', label: 'Department', value: record.department_id || '', options: deptOpts, required: true })}
      ${textInput({ field: 'code', label: 'Course Code', value: record.code || '', required: true, placeholder: 'CS-401' })}
      ${textInput({ field: 'title', label: 'Course Title', value: record.title || '', required: true, full: true })}
      ${textInput({ field: 'credits', label: 'Credits (1-12)', type: 'number', value: record.credits ?? 3, required: true, min: 1, max: 12 })}
      ${textInput({ field: 'max_capacity', label: 'Max Capacity', type: 'number', value: record.max_capacity ?? 40, required: true, min: 1, max: 500 })}
      ${selectInput({ field: 'level', label: 'Course Level', value: record.level || 'Undergraduate', options: ['Undergraduate', 'Graduate', 'Doctorate'], required: true })}
      ${selectInput({ field: 'is_active', label: 'Offering Status', value: record.is_active === 0 || record.is_active === false ? 'false' : 'true', options: [{ value: 'true', label: 'Active (Open)' }, { value: 'false', label: 'Inactive (Archived)' }], required: true })}
      <div class="form-group full-width">
        <label for="field-description">Syllabus Summary / Description</label>
        <textarea class="form-control" data-field="description" id="field-description" rows="3" placeholder="Brief overview of topics covered...">${escapeHtml(record.description || '')}</textarea>
        <div class="field-error" data-error-for="description"></div>
      </div>
    </div>
  `;
}

export function renderDepartmentForm(record = {}) {
  return `
    <div class="form-grid">
      ${textInput({ field: 'code', label: 'Department Code', value: record.code || '', required: true, placeholder: 'PHYS' })}
      ${textInput({ field: 'name', label: 'Department Name', value: record.name || '', required: true, placeholder: 'Physics & Astronomy' })}
      ${textInput({ field: 'head_of_department', label: 'Head of Department', value: record.head_of_department || '', required: true })}
      ${textInput({ field: 'building', label: 'Building', value: record.building || '', required: true })}
      ${textInput({ field: 'budget', label: 'Annual Budget (USD)', type: 'number', value: record.budget ?? '1000000', required: true, min: 0, step: '0.01', full: true })}
    </div>
  `;
}

export function renderEnrollmentForm(record = {}, students = [], courses = []) {
  const studentOpts = [
    { value: '', label: 'Select student...' },
    ...students.map((s) => ({
      value: s.id,
      label: `${s.student_number} — ${s.first_name} ${s.last_name} (${s.status})`,
    })),
  ];

  const courseOpts = [
    { value: '', label: 'Select course...' },
    ...courses.map((c) => ({
      value: c.id,
      label: `${c.code} — ${c.title}${c.is_active ? '' : ' [Inactive]'}`,
    })),
  ];

  const today = new Date().toISOString().slice(0, 10);

  return `
    <div class="form-grid">
      ${selectInput({ field: 'student_id', label: 'Student', value: record.student_id || '', options: studentOpts, required: true, full: true })}
      ${selectInput({ field: 'course_id', label: 'Course', value: record.course_id || '', options: courseOpts, required: true, full: true })}
      ${selectInput({ field: 'semester', label: 'Semester', value: record.semester || 'Fall', options: ['Fall', 'Spring', 'Summer'], required: true })}
      ${textInput({ field: 'academic_year', label: 'Academic Year', type: 'number', value: record.academic_year || new Date().getFullYear(), required: true, min: 1990, max: 2100 })}
      ${selectInput({ field: 'status', label: 'Enrollment Status', value: record.status || 'Enrolled', options: ['Enrolled', 'Completed', 'Waitlisted', 'Dropped'], required: true })}
      ${selectInput({ field: 'grade', label: 'Grade', value: record.grade || 'IP', options: ['IP', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'F', 'W'], required: true })}
      ${textInput({ field: 'enrolled_at', label: 'Enrollment Date', type: 'date', value: record.enrolled_at || today, required: true, full: true })}
    </div>
  `;
}

export function readFormData(formEl, entityType) {
  const get = (field) => {
    const el = formEl.querySelector(`[data-field="${field}"]`);
    return el ? el.value : '';
  };

  if (entityType === 'students') {
    return {
      student_number: get('student_number'),
      department_id: get('department_id'),
      first_name: get('first_name'),
      last_name: get('last_name'),
      email: get('email'),
      phone: get('phone'),
      date_of_birth: get('date_of_birth'),
      gender: get('gender'),
      enrollment_year: get('enrollment_year'),
      status: get('status'),
      gpa: get('gpa'),
      address: get('address'),
      guardian: {
        full_name: get('guardian.full_name'),
        relationship: get('guardian.relationship'),
        phone: get('guardian.phone'),
        email: get('guardian.email'),
      },
    };
  }

  if (entityType === 'courses') {
    return {
      department_id: get('department_id'),
      code: get('code'),
      title: get('title'),
      credits: get('credits'),
      max_capacity: get('max_capacity'),
      level: get('level'),
      is_active: get('is_active') === 'true',
      description: get('description'),
    };
  }

  if (entityType === 'departments') {
    return {
      code: get('code'),
      name: get('name'),
      head_of_department: get('head_of_department'),
      building: get('building'),
      budget: get('budget'),
    };
  }

  return {
    student_id: get('student_id'),
    course_id: get('course_id'),
    semester: get('semester'),
    academic_year: get('academic_year'),
    status: get('status'),
    grade: get('grade'),
    enrolled_at: get('enrolled_at'),
  };
}
