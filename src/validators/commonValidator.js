const { BadRequestError } = require('../utils/errors');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\+?[0-9\s\-().]{7,24}$/;
const CODE_REGEX = /^[A-Za-z0-9][A-Za-z0-9\-_]{1,19}$/;
const STUDENT_NUM_REGEX = /^[A-Za-z0-9][A-Za-z0-9\-_]{2,23}$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parsePositiveInt(value, fieldName = 'id') {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new BadRequestError(`Invalid ${fieldName}: must be a positive integer.`);
  }
  return num;
}

function cleanString(value) {
  if (value === undefined || value === null) return '';
  return String(value).trim();
}

function validateRequiredText(errors, field, value, { label, min = 1, max = 255, pattern = null, patternMsg = null }) {
  const str = cleanString(value);
  if (!str) {
    errors[field] = `${label} is required.`;
    return str;
  }
  if (str.length < min || str.length > max) {
    errors[field] = `${label} must be between ${min} and ${max} characters.`;
    return str;
  }
  if (pattern && !pattern.test(str)) {
    errors[field] = patternMsg || `${label} has an invalid format.`;
  }
  return str;
}

function validateOptionalText(errors, field, value, { label, max = 255, pattern = null, patternMsg = null }) {
  const str = cleanString(value);
  if (!str) return null;
  if (str.length > max) {
    errors[field] = `${label} cannot exceed ${max} characters.`;
    return str;
  }
  if (pattern && !pattern.test(str)) {
    errors[field] = patternMsg || `${label} has an invalid format.`;
  }
  return str;
}

function validateNumberRange(errors, field, value, { label, min, max, integer = false, required = true }) {
  if (value === undefined || value === null || value === '') {
    if (required) {
      errors[field] = `${label} is required.`;
    }
    return null;
  }
  const num = Number(value);
  if (Number.isNaN(num) || !Number.isFinite(num)) {
    errors[field] = `${label} must be a valid number.`;
    return null;
  }
  if (integer && !Number.isInteger(num)) {
    errors[field] = `${label} must be a whole number.`;
    return null;
  }
  if (num < min || num > max) {
    errors[field] = `${label} must be between ${min} and ${max}.`;
    return null;
  }
  return num;
}

function validateEnum(errors, field, value, allowed, label, defaultValue = null) {
  const str = cleanString(value);
  if (!str) {
    if (defaultValue !== null) return defaultValue;
    errors[field] = `${label} is required.`;
    return null;
  }
  if (!allowed.includes(str)) {
    errors[field] = `${label} must be one of: ${allowed.join(', ')}.`;
    return str;
  }
  return str;
}

function validateIsoDate(errors, field, value, { label, minDate = '1920-01-01', maxDate = null, required = true }) {
  const str = cleanString(value);
  if (!str) {
    if (required) errors[field] = `${label} is required.`;
    return null;
  }
  if (!ISO_DATE_REGEX.test(str)) {
    errors[field] = `${label} must be in YYYY-MM-DD format.`;
    return str;
  }
  const date = new Date(`${str}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== str) {
    errors[field] = `${label} is not a valid calendar date.`;
    return str;
  }
  if (minDate && str < minDate) {
    errors[field] = `${label} cannot be earlier than ${minDate}.`;
  }
  if (maxDate && str > maxDate) {
    errors[field] = `${label} cannot be later than ${maxDate}.`;
  }
  return str;
}

module.exports = {
  EMAIL_REGEX,
  PHONE_REGEX,
  CODE_REGEX,
  STUDENT_NUM_REGEX,
  parsePositiveInt,
  cleanString,
  validateRequiredText,
  validateOptionalText,
  validateNumberRange,
  validateEnum,
  validateIsoDate,
};
