const { withTransaction } = require('../config/db');
const studentRepo = require('../repositories/studentRepository');
const departmentRepo = require('../repositories/departmentRepository');
const auditRepo = require('../repositories/auditRepository');
const { NotFoundError, ConflictError, ValidationError } = require('../utils/errors');

async function listStudents(filters) {
  return studentRepo.findAll(filters);
}

async function listStudentOptions() {
  return studentRepo.findAllOptions();
}

async function getStudentById(id) {
  const student = await studentRepo.findById(id);
  if (!student) {
    throw new NotFoundError(`Student #${id} not found.`);
  }
  return student;
}

async function createStudent(data) {
  return withTransaction(async (conn) => {
    const dept = await departmentRepo.findById(data.department_id, conn);
    if (!dept) {
      throw new ValidationError('Referenced department does not exist.', {
        department_id: 'Selected department does not exist.',
      });
    }

    const id = await studentRepo.create(conn, data);
    if (data.guardian) {
      await studentRepo.upsertPrimaryGuardian(conn, id, data.guardian);
    }

    const created = await studentRepo.findById(id, conn);
    await auditRepo.logAction(conn, {
      entity_type: 'STUDENT',
      entity_id: id,
      action: 'CREATE',
      summary: `Registered student ${created.student_number} (${created.first_name} ${created.last_name})`,
      details: { department_code: dept.code, status: created.status },
    });
    return created;
  });
}

async function updateStudent(id, data) {
  return withTransaction(async (conn) => {
    const existing = await studentRepo.findById(id, conn);
    if (!existing) {
      throw new NotFoundError(`Student #${id} not found.`);
    }

    const dept = await departmentRepo.findById(data.department_id, conn);
    if (!dept) {
      throw new ValidationError('Referenced department does not exist.', {
        department_id: 'Selected department does not exist.',
      });
    }

    await studentRepo.update(conn, id, data);
    if (data.guardian) {
      await studentRepo.upsertPrimaryGuardian(conn, id, data.guardian);
    }

    const updated = await studentRepo.findById(id, conn);
    await auditRepo.logAction(conn, {
      entity_type: 'STUDENT',
      entity_id: id,
      action: 'UPDATE',
      summary: `Updated student ${updated.student_number} (${updated.first_name} ${updated.last_name})`,
      details: { status: updated.status, gpa: updated.gpa },
    });
    return updated;
  });
}

async function deleteStudent(id) {
  return withTransaction(async (conn) => {
    const existing = await studentRepo.findById(id, conn);
    if (!existing) {
      throw new NotFoundError(`Student #${id} not found.`);
    }

    const enrollmentCount = await studentRepo.countEnrollments(conn, id);
    if (enrollmentCount > 0) {
      throw new ConflictError(
        `Cannot delete student "${existing.student_number}" because ${enrollmentCount} enrollment record(s) exist. Remove enrollments first to preserve academic integrity.`
      );
    }

    await studentRepo.remove(conn, id);
    await auditRepo.logAction(conn, {
      entity_type: 'STUDENT',
      entity_id: id,
      action: 'DELETE',
      summary: `Deleted student ${existing.student_number} (${existing.first_name} ${existing.last_name})`,
    });
    return { deletedId: id };
  });
}

module.exports = {
  listStudents,
  listStudentOptions,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
};
