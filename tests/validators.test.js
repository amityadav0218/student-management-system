const test = require('node:test');
const assert = require('node:assert/strict');

const { parsePositiveInt } = require('../src/validators/commonValidator');
const { validateDepartmentPayload } = require('../src/validators/departmentValidator');
const { validateCoursePayload } = require('../src/validators/courseValidator');
const { validateStudentPayload } = require('../src/validators/studentValidator');
const { validateEnrollmentPayload } = require('../src/validators/enrollmentValidator');
const { ValidationError, BadRequestError } = require('../src/utils/errors');

test('parsePositiveInt accepts positive integers and rejects invalid ids', () => {
  assert.equal(parsePositiveInt('42', 'id'), 42);
  assert.throws(() => parsePositiveInt('0', 'id'), BadRequestError);
  assert.throws(() => parsePositiveInt('-5', 'id'), BadRequestError);
  assert.throws(() => parsePositiveInt('abc', 'id'), BadRequestError);
  assert.throws(() => parsePositiveInt('1.5', 'id'), BadRequestError);
});

test('validateDepartmentPayload normalizes code and enforces required fields', () => {
  const valid = validateDepartmentPayload({
    code: 'cs-eng',
    name: 'Computer Science',
    head_of_department: 'Dr. Ada Lovelace',
    building: 'Turing Hall',
    budget: '1500000.5',
  });
  assert.equal(valid.code, 'CS-ENG');
  assert.equal(valid.budget, 1500000.5);

  assert.throws(
    () => validateDepartmentPayload({ code: '!', name: '', budget: -10 }),
    (err) =>
      err instanceof ValidationError &&
      Boolean(err.fieldErrors.code && err.fieldErrors.name && err.fieldErrors.budget)
  );
});

test('validateCoursePayload validates credits, capacity, and level', () => {
  const valid = validateCoursePayload({
    department_id: '1',
    code: 'cs-401',
    title: 'Database Internals',
    credits: '4',
    max_capacity: '45',
    level: 'Undergraduate',
    is_active: true,
  });
  assert.equal(valid.code, 'CS-401');
  assert.equal(valid.department_id, 1);
  assert.equal(valid.credits, 4);

  assert.throws(
    () =>
      validateCoursePayload({
        department_id: 0,
        code: 'A',
        title: 'DB',
        credits: 20,
        max_capacity: 900,
        level: 'Masters',
      }),
    (err) =>
      err instanceof ValidationError &&
      Boolean(
        err.fieldErrors.department_id &&
          err.fieldErrors.credits &&
          err.fieldErrors.max_capacity &&
          err.fieldErrors.level
      )
  );
});

test('validateStudentPayload validates core fields and optional guardian', () => {
  const valid = validateStudentPayload({
    student_number: 'stu-2026-100',
    first_name: 'Grace',
    last_name: 'Hopper',
    email: 'GRACE.HOPPER@UNIVERSITY.EDU',
    phone: '+1-555-0192',
    date_of_birth: '2004-06-15',
    gender: 'Female',
    department_id: 1,
    enrollment_year: 2026,
    status: 'Active',
    gpa: 3.95,
    guardian: {
      full_name: 'Mary Hopper',
      relationship: 'Parent',
      phone: '+1-555-0299',
      email: 'MARY@EXAMPLE.COM',
    },
  });

  assert.equal(valid.student_number, 'STU-2026-100');
  assert.equal(valid.email, 'grace.hopper@university.edu');
  assert.equal(valid.guardian.email, 'mary@example.com');

  assert.throws(
    () =>
      validateStudentPayload({
        student_number: 'x',
        first_name: '',
        last_name: 'H',
        email: 'not-an-email',
        phone: '123',
        date_of_birth: '2099-01-01',
        department_id: 1,
        enrollment_year: 1980,
        gpa: 4.5,
        guardian: {
          full_name: 'M',
          phone: 'bad',
        },
      }),
    (err) =>
      err instanceof ValidationError &&
      Boolean(
        err.fieldErrors.email &&
          err.fieldErrors.gpa &&
          err.fieldErrors.date_of_birth &&
          err.fieldErrors['guardian.full_name'] &&
          err.fieldErrors['guardian.phone']
      )
  );
});

test('validateEnrollmentPayload enforces status and grade consistency', () => {
  const valid = validateEnrollmentPayload({
    student_id: 1,
    course_id: 2,
    semester: 'Fall',
    academic_year: 2026,
    status: 'Completed',
    grade: 'A',
    enrolled_at: '2026-08-25',
  });
  assert.equal(valid.status, 'Completed');
  assert.equal(valid.grade, 'A');

  assert.throws(
    () =>
      validateEnrollmentPayload({
        student_id: 1,
        course_id: 2,
        semester: 'Fall',
        academic_year: 2026,
        status: 'Completed',
        grade: 'IP',
      }),
    (err) => err instanceof ValidationError && Boolean(err.fieldErrors.grade)
  );

  assert.throws(
    () =>
      validateEnrollmentPayload({
        student_id: 1,
        course_id: 2,
        semester: 'Spring',
        academic_year: 2026,
        status: 'Dropped',
        grade: 'A',
      }),
    (err) => err instanceof ValidationError && Boolean(err.fieldErrors.grade)
  );
});
