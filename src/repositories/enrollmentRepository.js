const { query } = require('../config/db');
const { parsePagination, resolveSort, WhereBuilder } = require('../utils/queryBuilder');

const SORT_COLUMNS = {
  student_name: 's.last_name',
  student_number: 's.student_number',
  course_code: 'c.code',
  course_title: 'c.title',
  semester: 'e.semester',
  academic_year: 'e.academic_year',
  status: 'e.status',
  grade: 'e.grade',
  enrolled_at: 'e.enrolled_at',
};

async function findAll(filters = {}) {
  const { page, limit, offset } = parsePagination(filters, { defaultLimit: 10, maxLimit: 100 });
  const { sortBy, sortDir, orderByClause } = resolveSort(
    filters.sortBy,
    filters.sortDir,
    SORT_COLUMNS,
    'academic_year',
    'DESC'
  );

  const wb = new WhereBuilder();
  wb.addLikeAny(
    [
      's.student_number',
      's.first_name',
      's.last_name',
      "CONCAT(s.first_name, ' ', s.last_name)",
      'c.code',
      'c.title',
      'd.code',
    ],
    filters.search
  );

  if (filters.student_id) {
    wb.add('e.student_id = ?', Number(filters.student_id));
  }
  if (filters.course_id) {
    wb.add('e.course_id = ?', Number(filters.course_id));
  }
  if (filters.department_id) {
    wb.add('c.department_id = ?', Number(filters.department_id));
  }
  if (filters.semester) {
    wb.add('e.semester = ?', filters.semester);
  }
  if (filters.academic_year) {
    wb.add('e.academic_year = ?', Number(filters.academic_year));
  }
  if (filters.status) {
    wb.add('e.status = ?', filters.status);
  }

  const { whereSql, params } = wb.build();

  const countRows = await query(
    `
      SELECT COUNT(*) AS total
      FROM enrollments e
      INNER JOIN students s ON s.id = e.student_id
      INNER JOIN courses c ON c.id = e.course_id
      INNER JOIN departments d ON d.id = c.department_id
      ${whereSql}
    `,
    params
  );
  const total = countRows[0].total;

  const rows = await query(
    `
      SELECT
        e.id,
        e.student_id,
        s.student_number,
        CONCAT(s.first_name, ' ', s.last_name) AS student_name,
        e.course_id,
        c.code AS course_code,
        c.title AS course_title,
        c.credits,
        d.code AS department_code,
        e.semester,
        e.academic_year,
        e.status,
        e.grade,
        e.enrolled_at,
        e.created_at,
        e.updated_at
      FROM enrollments e
      INNER JOIN students s ON s.id = e.student_id
      INNER JOIN courses c ON c.id = e.course_id
      INNER JOIN departments d ON d.id = c.department_id
      ${whereSql}
      ORDER BY ${orderByClause}, e.id DESC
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

async function findById(id, executor = null) {
  const exec = executor ? (sql, params) => executor.execute(sql, params).then(([r]) => r) : query;
  const rows = await exec(
    `
      SELECT
        e.id, e.student_id, s.student_number,
        CONCAT(s.first_name, ' ', s.last_name) AS student_name,
        e.course_id, c.code AS course_code, c.title AS course_title,
        e.semester, e.academic_year, e.status, e.grade, e.enrolled_at,
        e.created_at, e.updated_at
      FROM enrollments e
      INNER JOIN students s ON s.id = e.student_id
      INNER JOIN courses c ON c.id = e.course_id
      WHERE e.id = ?
    `,
    [id]
  );
  return rows[0] || null;
}

async function countActiveInCourseTerm(executor, courseId, semester, academicYear, excludeEnrollmentId = null) {
  const params = [courseId, semester, academicYear];
  let sql = `
    SELECT COUNT(*) AS count
    FROM enrollments
    WHERE course_id = ? AND semester = ? AND academic_year = ? AND status = 'Enrolled'
  `;
  if (excludeEnrollmentId) {
    sql += ' AND id != ?';
    params.push(excludeEnrollmentId);
  }
  const [rows] = await executor.execute(sql, params);
  return rows[0].count;
}

async function create(executor, data) {
  const [result] = await executor.execute(
    `
      INSERT INTO enrollments (student_id, course_id, semester, academic_year, status, grade, enrolled_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    [
      data.student_id,
      data.course_id,
      data.semester,
      data.academic_year,
      data.status,
      data.grade,
      data.enrolled_at,
    ]
  );
  return result.insertId;
}

async function update(executor, id, data) {
  const [result] = await executor.execute(
    `
      UPDATE enrollments
      SET student_id = ?, course_id = ?, semester = ?, academic_year = ?, status = ?, grade = ?, enrolled_at = ?
      WHERE id = ?
    `,
    [
      data.student_id,
      data.course_id,
      data.semester,
      data.academic_year,
      data.status,
      data.grade,
      data.enrolled_at,
      id,
    ]
  );
  return result.affectedRows > 0;
}

async function remove(executor, id) {
  const [result] = await executor.execute('DELETE FROM enrollments WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = {
  findAll,
  findById,
  countActiveInCourseTerm,
  create,
  update,
  remove,
};
