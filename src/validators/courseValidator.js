const { ValidationError } = require('../utils/errors');
const {
  CODE_REGEX,
  validateRequiredText,
  validateOptionalText,
  validateNumberRange,
  validateEnum,
} = require('./commonValidator');

const COURSE_LEVELS = ['Undergraduate', 'Graduate', 'Doctorate'];

function validateCoursePayload(body = {}) {
  const errors = {};

  const department_id = validateNumberRange(errors, 'department_id', body.department_id, {
    label: 'Department',
    min: 1,
    max: Number.MAX_SAFE_INTEGER,
    integer: true,
    required: true,
  });

  const code = validateRequiredText(errors, 'code', body.code, {
    label: 'Course code',
    min: 2,
    max: 20,
    pattern: CODE_REGEX,
    patternMsg: 'Course code must contain only letters, numbers, hyphens, or underscores.',
  }).toUpperCase();

  const title = validateRequiredText(errors, 'title', body.title, {
    label: 'Course title',
    min: 3,
    max: 150,
  });

  const credits = validateNumberRange(errors, 'credits', body.credits, {
    label: 'Credits',
    min: 1,
    max: 12,
    integer: true,
    required: true,
  });

  const max_capacity = validateNumberRange(errors, 'max_capacity', body.max_capacity, {
    label: 'Max capacity',
    min: 1,
    max: 500,
    integer: true,
    required: true,
  });

  const level = validateEnum(errors, 'level', body.level, COURSE_LEVELS, 'Course level', 'Undergraduate');
  const description = validateOptionalText(errors, 'description', body.description, {
    label: 'Description',
    max: 2000,
  });

  let is_active = true;
  if (body.is_active !== undefined) {
    if (typeof body.is_active === 'boolean') {
      is_active = body.is_active;
    } else if (body.is_active === 'true' || body.is_active === 1 || body.is_active === '1') {
      is_active = true;
    } else if (body.is_active === 'false' || body.is_active === 0 || body.is_active === '0') {
      is_active = false;
    } else {
      errors.is_active = 'Active status must be a boolean.';
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new ValidationError('Please fix the course form errors.', errors);
  }

  return {
    department_id,
    code,
    title,
    credits,
    max_capacity,
    level,
    description,
    is_active,
  };
}

module.exports = {
  COURSE_LEVELS,
  validateCoursePayload,
};
