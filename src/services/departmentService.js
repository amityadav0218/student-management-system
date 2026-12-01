const { withTransaction } = require('../config/db');
const departmentRepo = require('../repositories/departmentRepository');
const auditRepo = require('../repositories/auditRepository');
const { NotFoundError, ConflictError } = require('../utils/errors');

async function listDepartments(filters) {
  return departmentRepo.findAll(filters);
}

async function listDepartmentOptions() {
  return departmentRepo.findAllOptions();
}

async function getDepartmentById(id) {
  const dept = await departmentRepo.findById(id);
  if (!dept) {
    throw new NotFoundError(`Department #${id} not found.`);
  }
  return dept;
}

async function createDepartment(data) {
  return withTransaction(async (conn) => {
    const id = await departmentRepo.create(conn, data);
    const created = await departmentRepo.findById(id, conn);
    await auditRepo.logAction(conn, {
      entity_type: 'DEPARTMENT',
      entity_id: id,
      action: 'CREATE',
      summary: `Created department ${created.code} (${created.name})`,
      details: { code: created.code, name: created.name },
    });
    return created;
  });
}

async function updateDepartment(id, data) {
  return withTransaction(async (conn) => {
    const existing = await departmentRepo.findById(id, conn);
    if (!existing) {
      throw new NotFoundError(`Department #${id} not found.`);
    }

    await departmentRepo.update(conn, id, data);
    const updated = await departmentRepo.findById(id, conn);
    await auditRepo.logAction(conn, {
      entity_type: 'DEPARTMENT',
      entity_id: id,
      action: 'UPDATE',
      summary: `Updated department ${updated.code} (${updated.name})`,
      details: { before: existing.code, after: updated.code },
    });
    return updated;
  });
}

async function deleteDepartment(id) {
  return withTransaction(async (conn) => {
    const existing = await departmentRepo.findById(id, conn);
    if (!existing) {
      throw new NotFoundError(`Department #${id} not found.`);
    }

    if (existing.student_count > 0 || existing.course_count > 0) {
      throw new ConflictError(
        `Cannot delete department "${existing.name}" because it has ${existing.student_count} student(s) and ${existing.course_count} course(s) assigned.`
      );
    }

    await departmentRepo.remove(conn, id);
    await auditRepo.logAction(conn, {
      entity_type: 'DEPARTMENT',
      entity_id: id,
      action: 'DELETE',
      summary: `Deleted department ${existing.code} (${existing.name})`,
    });
    return { deletedId: id };
  });
}

module.exports = {
  listDepartments,
  listDepartmentOptions,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
};
