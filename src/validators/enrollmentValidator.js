const { ValidationError } = require('../utils/errors');
const {
  validateNumberRange,
  validateEnum,
  validateIsoDate,
} = require('./commonValidator');

const SEMESTERS = ['Fall', 'Spring', 'Summer'];
const ENROLLMENT_STATUSES = ['Enrolled', 'Completed', 'Dropped', 'Waitlisted'];
const GRADES = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'F', 'W', 'IP'];

function validateEnrollmentPayload(body = {}) {
  const errors = {};

  const student_id = validateNumberRange(errors, 'student_id', body.student_id, {
    label: 'Student',
    min: 1,
    max: Number.MAX_SAFE_INTEGER,
    integer: true,
    required: true,
  });

  const course_id = validateNumberRange(errors, 'course_id', body.course_id, {
    label: 'Course',
    min: 1,
    max: Number.MAX_SAFE_INTEGER,
    integer: true,
    required: true,
  });

  const semester = validateEnum(errors, 'semester', body.semester, SEMESTERS, 'Semester');

  const academic_year = validateNumberRange(errors, 'academic_year', body.academic_year, {
    label: 'Academic year',
    min: 1990,
    max: 2100,
    integer: true,
    required: true,
  });

  const status = validateEnum(
    errors,
    'status',
    body.status,
    ENROLLMENT_STATUSES,
    'Enrollment status',
    'Enrolled'
  );

  const grade = validateEnum(errors, 'grade', body.grade, GRADES, 'Grade', 'IP');

  const defaultEnrolledAt = new Date().toISOString().slice(0, 10);
  const enrolled_at = validateIsoDate(
    errors,
    'enrolled_at',
    body.enrolled_at || defaultEnrolledAt,
    {
      label: 'Enrollment date',
      minDate: '1990-01-01',
      maxDate: '2100-12-31',
      required: true,
    }
  );

  // Business validation: Completed enrollment cannot remain In Progress (IP)
  if (status === 'Completed' && grade === 'IP') {
    errors.grade = 'Completed enrollments must have a final letter grade instead of IP.';
  }
  if (status === 'Dropped' && grade !== 'W' && grade !== 'IP') {
    errors.grade = 'Dropped enrollments should have grade W (Withdrawn) or IP.';
  }

  if (Object.keys(errors).length > 0) {
    throw new ValidationError('Please fix the enrollment form errors.', errors);
  }

  return {
    student_id,
    course_id,
    semester,
    academic_year,
    status,
    grade,
    enrolled_at,
  };
}

module.exports = {
  SEMESTERS,
  ENROLLMENT_STATUSES,
  GRADES,
  validateEnrollmentPayload,
};
