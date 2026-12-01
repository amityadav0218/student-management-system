const { query } = require('../config/db');
const { parsePagination, resolveSort, WhereBuilder } = require('../utils/queryBuilder');

const SORT_COLUMNS = {
  student_number: 's.student_number',
  last_name: 's.last_name',
  first_name: 's.first_name',
  email: 's.email',
  department_name: 'd.name',
  enrollment_year: 's.enrollment_year',
  status: 's.status',
  gpa: 's.gpa',
  created_at: 's.created_at',
};

async function findAll(filters = {}) {
  const { page, limit, offset } = parsePagination(filters, { defaultLimit: 10, maxLimit: 100 });
  const { sortBy, sortDir, orderByClause } = resolveSort(
    filters.sortBy,
    filters.sortDir,
    SORT_COLUMNS,
    'created_at',
    'DESC'
  );

  const wb = new WhereBuilder();
  wb.addLikeAny(
    [
      's.student_number',
      's.first_name',
      's.last_name',
      "CONCAT(s.first_name, ' ', s.last_name)",
      's.email',
      's.phone',
      'd.name',
      'd.code',
    ],
    filters.search
  );

  if (filters.department_id) {
    wb.add('s.department_id = ?', Number(filters.department_id));
  }
  if (filters.status) {
    wb.add('s.status = ?', filters.status);
  }
  if (filters.enrollment_year) {
    wb.add('s.enrollment_year = ?', Number(filters.enrollment_year));
  }
  if (filters.minGpa !== undefined && filters.minGpa !== '') {
    const minGpa = Number(filters.minGpa);
    if (!Number.isNaN(minGpa)) {
      wb.add('s.gpa >= ?', minGpa);
    }
  }
  if (filters.maxGpa !== undefined && filters.maxGpa !== '') {
    const maxGpa = Number(filters.maxGpa);
    if (!Number.isNaN(maxGpa)) {
      wb.add('s.gpa <= ?', maxGpa);
    }
  }

  const { whereSql, params } = wb.build();

  const countRows = await query(
    `
      SELECT COUNT(*) AS total
      FROM students s
      INNER JOIN departments d ON d.id = s.department_id
      ${whereSql}
    `,
    params
  );
  const total = countRows[0].total;

  const rows = await query(
    `
      SELECT
        s.id,
        s.student_number,
        s.first_name,
        s.last_name,
        s.email,
        s.phone,
        s.date_of_birth,
        s.gender,
        s.department_id,
        d.code AS department_code,
        d.name AS department_name,
        s.enrollment_year,
        s.status,
        s.gpa,
        s.address,
        s.created_at,
        s.updated_at,
        COALESCE(e_agg.enrollment_count, 0) AS enrollment_count
      FROM students s
      INNER JOIN departments d ON d.id = s.department_id
      LEFT JOIN (
        SELECT student_id, COUNT(*) AS enrollment_count
        FROM enrollments
        GROUP BY student_id
      ) e_agg ON e_agg.student_id = s.id
      ${whereSql}
      ORDER BY ${orderByClause}, s.id DESC
      LIMIT ${limit} OFFSET ${offset}
    `,
    params
  );

  return {
    items: rows,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      sortBy,
      sortDir,
    },
  };
}

async function findAllOptions() {
  return query(`
    SELECT s.id, s.student_number, s.first_name, s.last_name, s.status, d.code AS department_code
    FROM students s
    INNER JOIN departments d ON d.id = s.department_id
    ORDER BY s.last_name ASC, s.first_name ASC
  `);
}

async function findById(id, executor = null) {
  const exec = executor ? (sql, params) => executor.execute(sql, params).then(([r]) => r) : query;
  const rows = await exec(
    `
      SELECT
        s.id, s.student_number, s.first_name, s.last_name, s.email, s.phone,
        s.date_of_birth, s.gender, s.department_id,
        d.code AS department_code, d.name AS department_name,
        s.enrollment_year, s.status, s.gpa, s.address,
        s.created_at, s.updated_at
      FROM students s
      INNER JOIN departments d ON d.id = s.department_id
      WHERE s.id = ?
    `,
    [id]
  );
  if (!rows[0]) return null;

  const guardians = await exec(
    `
      SELECT id, student_id, full_name, relationship, phone, email, is_primary
      FROM guardians
      WHERE student_id = ?
      ORDER BY is_primary DESC, id ASC
    `,
    [id]
  );

  const enrollments = await exec(
    `
      SELECT
        e.id, e.course_id, c.code AS course_code, c.title AS course_title, c.credits,
        e.semester, e.academic_year, e.status, e.grade, e.enrolled_at
      FROM enrollments e
      INNER JOIN courses c ON c.id = e.course_id
      WHERE e.student_id = ?
      ORDER BY e.academic_year DESC, e.semester ASC
    `,
    [id]
  );

  return {
    ...rows[0],
    guardian: guardians[0] || null,
    guardians,
    enrollments,
  };
}

async function countEnrollments(executor, studentId) {
  const [rows] = await executor.execute(
    'SELECT COUNT(*) AS count FROM enrollments WHERE student_id = ?',
    [studentId]
  );
  return rows[0].count;
}

async function create(executor, data) {
  const [result] = await executor.execute(
    `
      INSERT INTO students (
        student_number, first_name, last_name, email, phone, date_of_birth,
        gender, department_id, enrollment_year, status, gpa, address
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      data.student_number,
      data.first_name,
      data.last_name,
      data.email,
      data.phone,
      data.date_of_birth,
      data.gender,
      data.department_id,
      data.enrollment_year,
      data.status,
      data.gpa,
      data.address,
    ]
  );
  return result.insertId;
}

async function upsertPrimaryGuardian(executor, studentId, guardian) {
  if (!guardian) return;
  const [existing] = await executor.execute(
    'SELECT id FROM guardians WHERE student_id = ? AND is_primary = 1 LIMIT 1',
    [studentId]
  );

  if (existing.length > 0) {
    await executor.execute(
      `
        UPDATE guardians
        SET full_name = ?, relationship = ?, phone = ?, email = ?
        WHERE id = ?
      `,
      [guardian.full_name, guardian.relationship, guardian.phone, guardian.email, existing[0].id]
    );
  } else {
    await executor.execute(
      `
        INSERT INTO guardians (student_id, full_name, relationship, phone, email, is_primary)
        VALUES (?, ?, ?, ?, ?, 1)
      `,
      [studentId, guardian.full_name, guardian.relationship, guardian.phone, guardian.email]
    );
  }
}

async function update(executor, id, data) {
  const [result] = await executor.execute(
    `
      UPDATE students
      SET
        student_number = ?, first_name = ?, last_name = ?, email = ?, phone = ?,
        date_of_birth = ?, gender = ?, department_id = ?, enrollment_year = ?,
        status = ?, gpa = ?, address = ?
      WHERE id = ?
    `,
    [
      data.student_number,
      data.first_name,
      data.last_name,
      data.email,
      data.phone,
      data.date_of_birth,
      data.gender,
      data.department_id,
      data.enrollment_year,
      data.status,
      data.gpa,
      data.address,
      id,
    ]
  );
  return result.affectedRows > 0;
}

async function remove(executor, id) {
  const [result] = await executor.execute('DELETE FROM students WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = {
  findAll,
  findAllOptions,
  findById,
  countEnrollments,
  create,
  upsertPrimaryGuardian,
  update,
  remove,
};
