const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\+?[0-9\s\-().]{7,24}$/;
const CODE_REGEX = /^[A-Za-z0-9][A-Za-z0-9\-_]{1,19}$/;
const STUDENT_NUM_REGEX = /^[A-Za-z0-9][A-Za-z0-9\-_]{2,23}$/;

function reqText(errors, field, val, label, min, max, pattern = null, patternMsg = null) {
  const s = (val ?? '').toString().trim();
  if (!s) {
    errors[field] = `${label} is required.`;
    return s;
  }
  if (s.length < min || s.length > max) {
    errors[field] = `${label} must be between ${min} and ${max} characters.`;
    return s;
  }
  if (pattern && !pattern.test(s)) {
    errors[field] = patternMsg || `${label} has an invalid format.`;
  }
  return s;
}

function numRange(errors, field, val, label, min, max, integer = false) {
  if (val === '' || val === null || val === undefined) {
    errors[field] = `${label} is required.`;
    return null;
  }
  const n = Number(val);
  if (Number.isNaN(n) || !Number.isFinite(n)) {
    errors[field] = `${label} must be a valid number.`;
    return null;
  }
  if (integer && !Number.isInteger(n)) {
    errors[field] = `${label} must be a whole number.`;
    return null;
  }
  if (n < min || n > max) {
    errors[field] = `${label} must be between ${min} and ${max}.`;
    return null;
  }
  return n;
}

export function validateDepartmentForm(data) {
  const errors = {};
  reqText(errors, 'code', data.code, 'Department code', 2, 16, CODE_REGEX, 'Use 2-16 letters, numbers, hyphens, or underscores.');
  reqText(errors, 'name', data.name, 'Department name', 2, 120);
  reqText(errors, 'head_of_department', data.head_of_department, 'Head of department', 2, 120);
  reqText(errors, 'building', data.building, 'Building', 2, 80);
  numRange(errors, 'budget', data.budget, 'Annual budget', 0, 999999999.99, false);
  return errors;
}

export function validateCourseForm(data) {
  const errors = {};
  numRange(errors, 'department_id', data.department_id, 'Department', 1, 9999999, true);
  reqText(errors, 'code', data.code, 'Course code', 2, 20, CODE_REGEX, 'Use 2-20 letters, numbers, hyphens, or underscores.');
  reqText(errors, 'title', data.title, 'Course title', 3, 150);
  numRange(errors, 'credits', data.credits, 'Credits', 1, 12, true);
  numRange(errors, 'max_capacity', data.max_capacity, 'Max capacity', 1, 500, true);
  if (!['Undergraduate', 'Graduate', 'Doctorate'].includes(data.level)) {
    errors.level = 'Please select a valid course level.';
  }
  return errors;
}

export function validateStudentForm(data) {
  const errors = {};
  reqText(
    errors,
    'student_number',
    data.student_number,
    'Student ID',
    3,
    24,
    STUDENT_NUM_REGEX,
    'Use 3-24 letters, numbers, hyphens, or underscores.'
  );
  reqText(errors, 'first_name', data.first_name, 'First name', 2, 80);
  reqText(errors, 'last_name', data.last_name, 'Last name', 2, 80);
  reqText(errors, 'email', data.email, 'Email', 5, 160, EMAIL_REGEX, 'Enter a valid email address.');
  reqText(errors, 'phone', data.phone, 'Phone', 7, 25, PHONE_REGEX, 'Enter a valid phone number.');

  const dob = (data.date_of_birth ?? '').trim();
  const today = new Date().toISOString().slice(0, 10);
  if (!dob) {
    errors.date_of_birth = 'Date of birth is required.';
  } else if (dob < '1930-01-01' || dob > today) {
    errors.date_of_birth = `Date of birth must be between 1930-01-01 and ${today}.`;
  }

  numRange(errors, 'department_id', data.department_id, 'Department', 1, 9999999, true);
  numRange(errors, 'enrollment_year', data.enrollment_year, 'Enrollment year', 1990, 2100, true);
  numRange(errors, 'gpa', data.gpa, 'GPA', 0, 4, false);

  const g = data.guardian || {};
  const hasGuardian = (g.full_name || '').trim() || (g.phone || '').trim() || (g.email || '').trim();
  if (hasGuardian) {
    reqText(errors, 'guardian.full_name', g.full_name, 'Guardian full name', 2, 120);
    reqText(errors, 'guardian.phone', g.phone, 'Guardian phone', 7, 25, PHONE_REGEX, 'Enter a valid guardian phone number.');
    if ((g.email || '').trim() && !EMAIL_REGEX.test(g.email.trim())) {
      errors['guardian.email'] = 'Enter a valid guardian email address.';
    }
  }

  return errors;
}

export function validateEnrollmentForm(data) {
  const errors = {};
  numRange(errors, 'student_id', data.student_id, 'Student', 1, 9999999, true);
  numRange(errors, 'course_id', data.course_id, 'Course', 1, 9999999, true);
  if (!['Fall', 'Spring', 'Summer'].includes(data.semester)) {
    errors.semester = 'Please select a semester.';
  }
  numRange(errors, 'academic_year', data.academic_year, 'Academic year', 1990, 2100, true);
  if (!data.enrolled_at) {
    errors.enrolled_at = 'Enrollment date is required.';
  }
  if (data.status === 'Completed' && data.grade === 'IP') {
    errors.grade = 'Completed enrollments must have a final letter grade instead of IP.';
  }
  if (data.status === 'Dropped' && data.grade !== 'W' && data.grade !== 'IP') {
    errors.grade = 'Dropped enrollments should have grade W or IP.';
  }
  return errors;
}

export function clearFieldErrors(formEl) {
  formEl.querySelectorAll('.form-control.is-invalid').forEach((el) => {
    el.classList.remove('is-invalid');
  });
  formEl.querySelectorAll('.field-error').forEach((el) => {
    el.textContent = '';
  });
}

export function applyFieldErrors(formEl, errors = {}) {
  clearFieldErrors(formEl);
  Object.entries(errors).forEach(([field, message]) => {
    const input = formEl.querySelector(`[data-field="${field}"]`);
    const errEl = formEl.querySelector(`[data-error-for="${field}"]`);
    if (input) input.classList.add('is-invalid');
    if (errEl) errEl.textContent = message;
  });
}
