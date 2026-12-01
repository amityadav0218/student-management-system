const { query } = require('../config/db');
const { parsePagination, resolveSort, WhereBuilder } = require('../utils/queryBuilder');

const SORT_COLUMNS = {
  code: 'd.code',
  name: 'd.name',
  head_of_department: 'd.head_of_department',
  building: 'd.building',
  budget: 'd.budget',
  student_count: 'student_count',
  course_count: 'course_count',
  created_at: 'd.created_at',
};

async function findAll(filters = {}) {
  const { page, limit, offset } = parsePagination(filters, { defaultLimit: 10, maxLimit: 100 });
  const { sortBy, sortDir, orderByClause } = resolveSort(
    filters.sortBy,
    filters.sortDir,
    SORT_COLUMNS,
    'name',
    'ASC'
  );

  const wb = new WhereBuilder();
  wb.addLikeAny(['d.code', 'd.name', 'd.head_of_department', 'd.building'], filters.search);

  const { whereSql, params } = wb.build();

  const countRows = await query(
    `SELECT COUNT(*) AS total FROM departments d ${whereSql}`,
    params
  );
  const total = countRows[0].total;

  const rows = await query(
    `
      SELECT
        d.id,
        d.code,
        d.name,
        d.head_of_department,
        d.building,
        d.budget,
        d.created_at,
        d.updated_at,
        COALESCE(s_agg.student_count, 0) AS student_count,
        COALESCE(c_agg.course_count, 0) AS course_count
      FROM departments d
      LEFT JOIN (
        SELECT department_id, COUNT(*) AS student_count
        FROM students
        GROUP BY department_id
      ) s_agg ON s_agg.department_id = d.id
      LEFT JOIN (
        SELECT department_id, COUNT(*) AS course_count
        FROM courses
        GROUP BY department_id
      ) c_agg ON c_agg.department_id = d.id
      ${whereSql}
      ORDER BY ${orderByClause}, d.id ASC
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
  return query('SELECT id, code, name FROM departments ORDER BY name ASC');
}

async function findById(id, executor = null) {
  const exec = executor ? (sql, params) => executor.execute(sql, params).then(([r]) => r) : query;
  const rows = await exec(
    `
      SELECT
        d.id, d.code, d.name, d.head_of_department, d.building, d.budget,
        d.created_at, d.updated_at,
        (SELECT COUNT(*) FROM students s WHERE s.department_id = d.id) AS student_count,
        (SELECT COUNT(*) FROM courses c WHERE c.department_id = d.id) AS course_count
      FROM departments d
      WHERE d.id = ?
    `,
    [id]
  );
  return rows[0] || null;
}

async function create(executor, data) {
  const [result] = await executor.execute(
    `
      INSERT INTO departments (code, name, head_of_department, building, budget)
      VALUES (?, ?, ?, ?, ?)
    `,
    [data.code, data.name, data.head_of_department, data.building, data.budget]
  );
  return result.insertId;
}

async function update(executor, id, data) {
  const [result] = await executor.execute(
    `
      UPDATE departments
      SET code = ?, name = ?, head_of_department = ?, building = ?, budget = ?
      WHERE id = ?
    `,
    [data.code, data.name, data.head_of_department, data.building, data.budget, id]
  );
  return result.affectedRows > 0;
}

async function remove(executor, id) {
  const [result] = await executor.execute('DELETE FROM departments WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = {
  findAll,
  findAllOptions,
  findById,
  create,
  update,
  remove,
};
