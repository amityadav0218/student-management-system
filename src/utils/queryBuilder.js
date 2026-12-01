/**
 * Parse and bound pagination parameters safely.
 * @param {{ page?: string|number, limit?: string|number }} query
 * @param {{ defaultLimit?: number, maxLimit?: number }} options
 */
function parsePagination(query = {}, { defaultLimit = 10, maxLimit = 100 } = {}) {
  const parsedPage = Number.parseInt(query.page, 10);
  const parsedLimit = Number.parseInt(query.limit, 10);

  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const limit = Number.isInteger(parsedLimit) && parsedLimit > 0
    ? Math.min(parsedLimit, maxLimit)
    : defaultLimit;
  const offset = (page - 1) * limit;

  return { page, limit, offset };
}

/**
 * Resolve sorting strictly via a column whitelist map to prevent SQL injection.
 * @param {string|undefined} sortBy
 * @param {string|undefined} sortDir
 * @param {Record<string, string>} allowedColumns
 * @param {string} defaultKey
 * @param {'ASC'|'DESC'} defaultDir
 */
function resolveSort(sortBy, sortDir, allowedColumns, defaultKey, defaultDir = 'ASC') {
  const safeKey = Object.prototype.hasOwnProperty.call(allowedColumns, sortBy)
    ? sortBy
    : defaultKey;
  const normalizedDir = String(sortDir || '').toUpperCase();
  const safeDir = normalizedDir === 'ASC' || normalizedDir === 'DESC'
    ? normalizedDir
    : defaultDir;

  return {
    sortBy: safeKey,
    sortDir: safeDir,
    orderByClause: `${allowedColumns[safeKey]} ${safeDir}`,
  };
}

/**
 * Build a parameterized SQL WHERE clause from condition snippets and parameters.
 */
class WhereBuilder {
  constructor() {
    this.clauses = [];
    this.params = [];
  }

  add(clause, ...params) {
    this.clauses.push(clause);
    this.params.push(...params);
    return this;
  }

  addLikeAny(columns, searchTerm) {
    const trimmed = typeof searchTerm === 'string' ? searchTerm.trim() : '';
    if (!trimmed) return this;
    const escaped = trimmed.replace(/[\\%_]/g, '\\$&');
    const pattern = `%${escaped}%`;
    const subclauses = columns.map((col) => `${col} LIKE ? ESCAPE '\\\\'`);
    this.clauses.push(`(${subclauses.join(' OR ')})`);
    for (let i = 0; i < columns.length; i += 1) {
      this.params.push(pattern);
    }
    return this;
  }

  build() {
    if (this.clauses.length === 0) {
      return { whereSql: '', params: [] };
    }
    return {
      whereSql: `WHERE ${this.clauses.join(' AND ')}`,
      params: this.params,
    };
  }
}

module.exports = {
  parsePagination,
  resolveSort,
  WhereBuilder,
};
