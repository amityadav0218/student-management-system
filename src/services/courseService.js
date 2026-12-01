const { withTransaction } = require('../config/db');
const courseRepo = require('../repositories/courseRepository');
const departmentRepo = require('../repositories/departmentRepository');
const auditRepo = require('../repositories/auditRepository');
const { NotFoundError, ConflictError, ValidationError } = require('../utils/errors');

async function listCourses(filters) {
  return courseRepo.findAll(filters);
}

async function listCourseOptions() {
  return courseRepo.findAllOptions();
}

async function getCourseById(id) {
  const course = await courseRepo.findById(id);
  if (!course) {
    throw new NotFoundError(`Course #${id} not found.`);
  }
  return course;
}

async function createCourse(data) {
  return withTransaction(async (conn) => {
    const dept = await departmentRepo.findById(data.department_id, conn);
    if (!dept) {
      throw new ValidationError('Referenced department does not exist.', {
        department_id: 'Selected department does not exist.',
      });
    }

    const id = await courseRepo.create(conn, data);
    const created = await courseRepo.findById(id, conn);
    await auditRepo.logAction(conn, {
      entity_type: 'COURSE',
      entity_id: id,
      action: 'CREATE',
      summary: `Created course ${created.code} (${created.title})`,
      details: { department_code: dept.code, credits: created.credits },
    });
    return created;
  });
}

async function updateCourse(id, data) {
  return withTransaction(async (conn) => {
    const existing = await courseRepo.findById(id, conn);
    if (!existing) {
      throw new NotFoundError(`Course #${id} not found.`);
    }

    const dept = await departmentRepo.findById(data.department_id, conn);
    if (!dept) {
      throw new ValidationError('Referenced department does not exist.', {
        department_id: 'Selected department does not exist.',
      });
    }

    if (data.max_capacity < existing.active_enrollments) {
      throw new ValidationError('Course capacity cannot be lower than current active enrollments.', {
        max_capacity: `Must be at least ${existing.active_enrollments} (currently enrolled students).`,
      });
    }

    await courseRepo.update(conn, id, data);
    const updated = await courseRepo.findById(id, conn);
    await auditRepo.logAction(conn, {
      entity_type: 'COURSE',
      entity_id: id,
      action: 'UPDATE',
      summary: `Updated course ${updated.code} (${updated.title})`,
    });
    return updated;
  });
}

async function deleteCourse(id) {
  return withTransaction(async (conn) => {
    const existing = await courseRepo.findById(id, conn);
    if (!existing) {
      throw new NotFoundError(`Course #${id} not found.`);
    }

    if (existing.total_enrollments > 0) {
      throw new ConflictError(
        `Cannot delete course "${existing.code}" because ${existing.total_enrollments} enrollment record(s) reference it.`
      );
    }

    await courseRepo.remove(conn, id);
    await auditRepo.logAction(conn, {
      entity_type: 'COURSE',
      entity_id: id,
      action: 'DELETE',
      summary: `Deleted course ${existing.code} (${existing.title})`,
    });
    return { deletedId: id };
  });
}

module.exports = {
  listCourses,
  listCourseOptions,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
};
