const { ValidationError } = require('../utils/errors');
const {
  CODE_REGEX,
  validateRequiredText,
  validateNumberRange,
} = require('./commonValidator');

function validateDepartmentPayload(body = {}) {
  const errors = {};

  const code = validateRequiredText(errors, 'code', body.code, {
    label: 'Department code',
    min: 2,
    max: 16,
    pattern: CODE_REGEX,
    patternMsg: 'Department code must contain only letters, numbers, hyphens, or underscores.',
  }).toUpperCase();

  const name = validateRequiredText(errors, 'name', body.name, {
    label: 'Department name',
    min: 2,
    max: 120,
  });

  const head_of_department = validateRequiredText(errors, 'head_of_department', body.head_of_department, {
    label: 'Head of department',
    min: 2,
    max: 120,
  });

  const building = validateRequiredText(errors, 'building', body.building, {
    label: 'Building',
    min: 2,
    max: 80,
  });

  const budget = validateNumberRange(errors, 'budget', body.budget ?? 0, {
    label: 'Annual budget',
    min: 0,
    max: 999999999.99,
    required: true,
  });

  if (Object.keys(errors).length > 0) {
    throw new ValidationError('Please fix the department form errors.', errors);
  }

  return {
    code,
    name,
    head_of_department,
    building,
    budget: Number(budget.toFixed(2)),
  };
}

module.exports = {
  validateDepartmentPayload,
};
