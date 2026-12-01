const { query } = require('../config/db');
const { parsePagination, resolveSort, WhereBuilder } = require('../utils/queryBuilder');

const SORT_COLUMNS = {
  code: 'c.code',
  title: 'c.title',
  department_name: 'd.name',
  credits: 'c.credits',
  max_capacity: 'c.max_capacity',
  enrolled_count: 'enrolled_count',
  level: 'c.level',
  is_active: 'c.is_active',
  created_at: 'c.created_at',
};

async function findAll(filters = {}) {
  const { page, limit, offset } = parsePagination(filters, { defaultLimit: 10, maxLimit: 100 });
  const { sortBy, sortDir, orderByClause } = resolveSort(
    filters.sortBy,
    filters.sortDir,
    SORT_COLUMNS,
    'code',
    'ASC'
  );

  const wb = new WhereBuilder();
  wb.addLikeAny(['c.code', 'c.title', 'c.description', 'd.name', 'd.code'], filters.search);

  if (filters.department_id) {
    wb.add('c.department_id = ?', Number(filters.department_id));
  }
  if (filters.level) {
    wb.add('c.level = ?', filters.level);
  }
  if (filters.is_active === 'true' || filters.is_active === '1') {
    wb.add('c.is_active = ?', 1);
  } else if (filters.is_active === 'false' || filters.is_active === '0') {
    wb.add('c.is_active = ?', 0);
  }

  const { whereSql, params } = wb.build();

  const countRows = await query(
    `
      SELECT COUNT(*) AS total
      FROM courses c
      INNER JOIN departments d ON d.id = c.department_id
      ${whereSql}
    `,
    params
  );
  const total = countRows[0].total;

  const rows = await query(
    `
      SELECT
        c.id,
        c.department_id,
        d.code AS department_code,
        d.name AS department_name,
        c.code,
        c.title,
        c.credits,
        c.max_capacity,
        c.level,
        c.description,
        c.is_active,
        c.created_at,
        c.updated_at,
        COALESCE(e_agg.enrolled_count, 0) AS enrolled_count
      FROM courses c
      INNER JOIN departments d ON d.id = c.department_id
      LEFT JOIN (
        SELECT course_id, COUNT(*) AS enrolled_count
        FROM enrollments
        WHERE status IN ('Enrolled', 'Waitlisted')
        GROUP BY course_id
      ) e_agg ON e_agg.course_id = c.id
      ${whereSql}
      ORDER BY ${orderByClause}, c.id ASC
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
    SELECT c.id, c.code, c.title, c.max_capacity, c.is_active, d.code AS department_code
    FROM courses c
    INNER JOIN departments d ON d.id = c.department_id
    ORDER BY c.code ASC
  `);
}

async function findById(id, executor = null) {
  const exec = executor ? (sql, params) => executor.execute(sql, params).then(([r]) => r) : query;
  const rows = await exec(
    `
      SELECT
        c.id, c.department_id, d.code AS department_code, d.name AS department_name,
        c.code, c.title, c.credits, c.max_capacity, c.level, c.description, c.is_active,
        c.created_at, c.updated_at,
        (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS total_enrollments,
        (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status = 'Enrolled') AS active_enrollments
      FROM courses c
      INNER JOIN departments d ON d.id = c.department_id
      WHERE c.id = ?
    `,
    [id]
  );
  return rows[0] || null;
}

async function create(executor, data) {
  const [result] = await executor.execute(
    `
      INSERT INTO courses (department_id, code, title, credits, max_capacity, level, description, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      data.department_id,
      data.code,
      data.title,
      data.credits,
      data.max_capacity,
      data.level,
      data.description,
      data.is_active ? 1 : 0,
    ]
  );
  return result.insertId;
}

async function update(executor, id, data) {
  const [result] = await executor.execute(
    `
      UPDATE courses
      SET department_id = ?, code = ?, title = ?, credits = ?, max_capacity = ?, level = ?, description = ?, is_active = ?
      WHERE id = ?
    `,
    [
      data.department_id,
      data.code,
      data.title,
      data.credits,
      data.max_capacity,
      data.level,
      data.description,
      data.is_active ? 1 : 0,
      id,
    ]
  );
  return result.affectedRows > 0;
}

async function remove(executor, id) {
  const [result] = await executor.execute('DELETE FROM courses WHERE id = ?', [id]);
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
