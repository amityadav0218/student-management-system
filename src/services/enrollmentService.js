const { withTransaction } = require('../config/db');
const enrollmentRepo = require('../repositories/enrollmentRepository');
const studentRepo = require('../repositories/studentRepository');
const courseRepo = require('../repositories/courseRepository');
const auditRepo = require('../repositories/auditRepository');
const { NotFoundError, ConflictError, ValidationError } = require('../utils/errors');

async function listEnrollments(filters) {
  return enrollmentRepo.findAll(filters);
}

async function getEnrollmentById(id) {
  const enrollment = await enrollmentRepo.findById(id);
  if (!enrollment) {
    throw new NotFoundError(`Enrollment #${id} not found.`);
  }
  return enrollment;
}

async function verifyStudentAndCourse(conn, data, excludeEnrollmentId = null) {
  const student = await studentRepo.findById(data.student_id, conn);
  if (!student) {
    throw new ValidationError('Referenced student does not exist.', {
      student_id: 'Selected student does not exist.',
    });
  }

  const course = await courseRepo.findById(data.course_id, conn);
  if (!course) {
    throw new ValidationError('Referenced course does not exist.', {
      course_id: 'Selected course does not exist.',
    });
  }

  if (data.status === 'Enrolled') {
    if (!course.is_active) {
      throw new ConflictError(`Course "${course.code}" is currently inactive and not accepting enrollments.`);
    }
    if (student.status === 'Suspended') {
      throw new ConflictError(`Student "${student.student_number}" is suspended and cannot enroll in active courses.`);
    }

    const activeCount = await enrollmentRepo.countActiveInCourseTerm(
      conn,
      data.course_id,
      data.semester,
      data.academic_year,
      excludeEnrollmentId
    );
    if (activeCount >= course.max_capacity) {
      throw new ConflictError(
        `Course "${course.code}" has reached capacity (${course.max_capacity}) for ${data.semester} ${data.academic_year}. Consider Waitlisted status.`
      );
    }
  }

  return { student, course };
}

async function createEnrollment(data) {
  return withTransaction(async (conn) => {
    const { student, course } = await verifyStudentAndCourse(conn, data);
    const id = await enrollmentRepo.create(conn, data);
    const created = await enrollmentRepo.findById(id, conn);

    await auditRepo.logAction(conn, {
      entity_type: 'ENROLLMENT',
      entity_id: id,
      action: 'CREATE',
      summary: `Enrolled ${student.student_number} in ${course.code} (${data.semester} ${data.academic_year})`,
      details: { status: created.status, grade: created.grade },
    });
    return created;
  });
}

async function updateEnrollment(id, data) {
  return withTransaction(async (conn) => {
    const existing = await enrollmentRepo.findById(id, conn);
    if (!existing) {
      throw new NotFoundError(`Enrollment #${id} not found.`);
    }

    const { student, course } = await verifyStudentAndCourse(conn, data, id);
    await enrollmentRepo.update(conn, id, data);
    const updated = await enrollmentRepo.findById(id, conn);

    await auditRepo.logAction(conn, {
      entity_type: 'ENROLLMENT',
      entity_id: id,
      action: 'UPDATE',
      summary: `Updated enrollment for ${student.student_number} in ${course.code} (${updated.status}, Grade: ${updated.grade})`,
    });
    return updated;
  });
}

async function deleteEnrollment(id) {
  return withTransaction(async (conn) => {
    const existing = await enrollmentRepo.findById(id, conn);
    if (!existing) {
      throw new NotFoundError(`Enrollment #${id} not found.`);
    }

    await enrollmentRepo.remove(conn, id);
    await auditRepo.logAction(conn, {
      entity_type: 'ENROLLMENT',
      entity_id: id,
      action: 'DELETE',
      summary: `Removed enrollment #${id} (${existing.student_number} - ${existing.course_code})`,
    });
    return { deletedId: id };
  });
}

module.exports = {
  listEnrollments,
  getEnrollmentById,
  createEnrollment,
  updateEnrollment,
  deleteEnrollment,
};
