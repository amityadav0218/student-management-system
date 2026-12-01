const { ValidationError } = require('../utils/errors');
const {
  EMAIL_REGEX,
  PHONE_REGEX,
  STUDENT_NUM_REGEX,
  cleanString,
  validateRequiredText,
  validateOptionalText,
  validateNumberRange,
  validateEnum,
  validateIsoDate,
} = require('./commonValidator');

const STUDENT_GENDERS = ['Male', 'Female', 'Non-Binary', 'Prefer Not to Say'];
const STUDENT_STATUSES = ['Active', 'On Leave', 'Graduated', 'Suspended'];
const GUARDIAN_RELATIONSHIPS = ['Parent', 'Legal Guardian', 'Spouse', 'Sibling', 'Other'];

function validateStudentPayload(body = {}) {
  const errors = {};

  const student_number = validateRequiredText(errors, 'student_number', body.student_number, {
    label: 'Student ID',
    min: 3,
    max: 24,
    pattern: STUDENT_NUM_REGEX,
    patternMsg: 'Student ID must use 3-24 letters, numbers, hyphens, or underscores.',
  }).toUpperCase();

  const first_name = validateRequiredText(errors, 'first_name', body.first_name, {
    label: 'First name',
    min: 2,
    max: 80,
  });

  const last_name = validateRequiredText(errors, 'last_name', body.last_name, {
    label: 'Last name',
    min: 2,
    max: 80,
  });

  const email = validateRequiredText(errors, 'email', body.email, {
    label: 'Email address',
    min: 5,
    max: 160,
    pattern: EMAIL_REGEX,
    patternMsg: 'Please enter a valid email address.',
  }).toLowerCase();

  const phone = validateRequiredText(errors, 'phone', body.phone, {
    label: 'Phone number',
    min: 7,
    max: 25,
    pattern: PHONE_REGEX,
    patternMsg: 'Please enter a valid phone number (7-24 digits/symbols).',
  });

  const todayIso = new Date().toISOString().slice(0, 10);
  const date_of_birth = validateIsoDate(errors, 'date_of_birth', body.date_of_birth, {
    label: 'Date of birth',
    minDate: '1930-01-01',
    maxDate: todayIso,
    required: true,
  });

  const gender = validateEnum(errors, 'gender', body.gender, STUDENT_GENDERS, 'Gender', 'Prefer Not to Say');

  const department_id = validateNumberRange(errors, 'department_id', body.department_id, {
    label: 'Department',
    min: 1,
    max: Number.MAX_SAFE_INTEGER,
    integer: true,
    required: true,
  });

  const enrollment_year = validateNumberRange(errors, 'enrollment_year', body.enrollment_year, {
    label: 'Enrollment year',
    min: 1990,
    max: 2100,
    integer: true,
    required: true,
  });

  const status = validateEnum(errors, 'status', body.status, STUDENT_STATUSES, 'Academic status', 'Active');

  const gpa = validateNumberRange(errors, 'gpa', body.gpa ?? 0, {
    label: 'GPA',
    min: 0.0,
    max: 4.0,
    required: true,
  });

  const address = validateOptionalText(errors, 'address', body.address, {
    label: 'Address',
    max: 255,
  });

  // Optional Primary Guardian / Emergency Contact validation
  let guardian = null;
  if (body.guardian && typeof body.guardian === 'object') {
    const hasAnyGuardianField =
      cleanString(body.guardian.full_name) ||
      cleanString(body.guardian.phone) ||
      cleanString(body.guardian.email);

    if (hasAnyGuardianField) {
      const full_name = validateRequiredText(errors, 'guardian.full_name', body.guardian.full_name, {
        label: 'Guardian full name',
        min: 2,
        max: 120,
      });
      const relationship = validateEnum(
        errors,
        'guardian.relationship',
        body.guardian.relationship,
        GUARDIAN_RELATIONSHIPS,
        'Guardian relationship',
        'Parent'
      );
      const guardianPhone = validateRequiredText(errors, 'guardian.phone', body.guardian.phone, {
        label: 'Guardian phone',
        min: 7,
        max: 25,
        pattern: PHONE_REGEX,
        patternMsg: 'Please enter a valid guardian phone number.',
      });
      const guardianEmail = validateOptionalText(errors, 'guardian.email', body.guardian.email, {
        label: 'Guardian email',
        max: 160,
        pattern: EMAIL_REGEX,
        patternMsg: 'Please enter a valid guardian email address.',
      });

      guardian = {
        full_name,
        relationship,
        phone: guardianPhone,
        email: guardianEmail ? guardianEmail.toLowerCase() : null,
      };
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new ValidationError('Please fix the student form errors.', errors);
  }

  return {
    student_number,
    first_name,
    last_name,
    email,
    phone,
    date_of_birth,
    gender,
    department_id,
    enrollment_year,
    status,
    gpa: Number(gpa.toFixed(2)),
    address,
    guardian,
  };
}

module.exports = {
  STUDENT_GENDERS,
  STUDENT_STATUSES,
  GUARDIAN_RELATIONSHIPS,
  validateStudentPayload,
};
