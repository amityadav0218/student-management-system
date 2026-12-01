class AppError extends Error {
  /**
   * @param {string} message
   * @param {number} statusCode
   * @param {string} code
   * @param {Record<string, string>|null} fieldErrors
   */
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', fieldErrors = null) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

class ValidationError extends AppError {
  constructor(message = 'Validation failed', fieldErrors = {}) {
    super(message, 422, 'VALIDATION_ERROR', fieldErrors);
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404, 'NOT_FOUND');
  }
}

class ConflictError extends AppError {
  constructor(message = 'Operation violates relational or uniqueness constraints', fieldErrors = null) {
    super(message, 409, 'CONFLICT', fieldErrors);
  }
}

class BadRequestError extends AppError {
  constructor(message = 'Bad request') {
    super(message, 400, 'BAD_REQUEST');
  }
}

/**
 * Translate low-level MySQL driver errors into structured HTTP AppErrors.
 * @param {any} err
 * @returns {AppError|null}
 */
function translateDatabaseError(err) {
  if (!err || !err.code) return null;

  switch (err.code) {
    case 'ER_DUP_ENTRY': {
      const msg = String(err.sqlMessage || '');
      const fieldErrors = {};
      if (msg.includes('uq_departments_code') || msg.includes('uq_courses_code')) {
        fieldErrors.code = 'This code already exists.';
      } else if (msg.includes('uq_departments_name')) {
        fieldErrors.name = 'A department with this name already exists.';
      } else if (msg.includes('uq_students_number')) {
        fieldErrors.student_number = 'This student number is already assigned.';
      } else if (msg.includes('uq_students_email')) {
        fieldErrors.email = 'This email address is already registered.';
      } else if (msg.includes('uq_enrollments_unique_term')) {
        return new ConflictError('Student is already enrolled in this course for the selected semester and year.');
      }
      return new ConflictError(
        'A record with one of these unique values already exists.',
        Object.keys(fieldErrors).length ? fieldErrors : null
      );
    }

    case 'ER_ROW_IS_REFERENCED_2':
    case 'ER_ROW_IS_REFERENCED':
      return new ConflictError(
        'Cannot delete this record because other records depend on it. Remove or reassign dependent records first.'
      );

    case 'ER_NO_REFERENCED_ROW_2':
    case 'ER_NO_REFERENCED_ROW':
      return new BadRequestError('Referenced parent record does not exist.');

    case 'ER_CHECK_CONSTRAINT_VIOLATED':
      return new ValidationError('One or more values violate database range constraints.');

    default:
      return null;
  }
}

module.exports = {
  AppError,
  ValidationError,
  NotFoundError,
  ConflictError,
  BadRequestError,
  translateDatabaseError,
};
