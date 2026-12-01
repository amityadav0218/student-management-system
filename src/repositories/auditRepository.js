const { query } = require('../config/db');
const { parsePagination, resolveSort, WhereBuilder } = require('../utils/queryBuilder');

const SORT_COLUMNS = {
  created_at: 'al.created_at',
  entity_type: 'al.entity_type',
  action: 'al.action',
};

async function logAction(executor, { entity_type, entity_id, action, summary, details = null }) {
  const sql = `
    INSERT INTO audit_logs (entity_type, entity_id, action, summary, details)
    VALUES (?, ?, ?, ?, ?)
  `;
  const jsonDetails = details ? JSON.stringify(details) : null;
  await executor.execute(sql, [entity_type, entity_id, action, summary, jsonDetails]);
}

async function listLogs(filters = {}) {
  const { page, limit, offset } = parsePagination(filters, { defaultLimit: 15, maxLimit: 100 });
  const { sortBy, sortDir, orderByClause } = resolveSort(
    filters.sortBy,
    filters.sortDir,
    SORT_COLUMNS,
    'created_at',
    'DESC'
  );

  const wb = new WhereBuilder();
  wb.addLikeAny(['al.summary', 'al.entity_type', 'al.action'], filters.search);

  if (filters.entity_type) {
    wb.add('al.entity_type = ?', filters.entity_type);
  }
  if (filters.action) {
    wb.add('al.action = ?', filters.action);
  }

  const { whereSql, params } = wb.build();

  const countRows = await query(
    `SELECT COUNT(*) AS total FROM audit_logs al ${whereSql}`,
    params
  );
  const total = countRows[0].total;

  const rows = await query(
    `
      SELECT al.id, al.entity_type, al.entity_id, al.action, al.summary, al.details, al.created_at
      FROM audit_logs al
      ${whereSql}
      ORDER BY ${orderByClause}, al.id DESC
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

module.exports = {
  logAction,
  listLogs,
};
