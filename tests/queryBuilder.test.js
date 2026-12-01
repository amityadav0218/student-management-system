const test = require('node:test');
const assert = require('node:assert/strict');

const { parsePagination, resolveSort, WhereBuilder } = require('../src/utils/queryBuilder');

test('parsePagination bounds page and limit safely', () => {
  assert.deepEqual(parsePagination({ page: '2', limit: '25' }), { page: 2, limit: 25, offset: 25 });
  assert.deepEqual(parsePagination({ page: '-3', limit: '9999' }, { maxLimit: 100 }), {
    page: 1,
    limit: 100,
    offset: 0,
  });
  assert.deepEqual(parsePagination({}), { page: 1, limit: 10, offset: 0 });
});

test('resolveSort rejects SQL injection payloads via strict whitelist', () => {
  const allowed = {
    last_name: 's.last_name',
    gpa: 's.gpa',
  };

  const injected = resolveSort('gpa; DROP TABLE students;--', 'DESC; --', allowed, 'last_name', 'ASC');
  assert.equal(injected.sortBy, 'last_name');
  assert.equal(injected.sortDir, 'ASC');
  assert.equal(injected.orderByClause, 's.last_name ASC');

  const valid = resolveSort('gpa', 'desc', allowed, 'last_name', 'ASC');
  assert.equal(valid.sortBy, 'gpa');
  assert.equal(valid.sortDir, 'DESC');
  assert.equal(valid.orderByClause, 's.gpa DESC');
});

test('WhereBuilder parameterizes values and escapes LIKE wildcards', () => {
  const wb = new WhereBuilder();
  wb.add('s.department_id = ?', 3);
  wb.addLikeAny(['s.first_name', 's.email'], '100%_test\\user');

  const { whereSql, params } = wb.build();
  assert.equal(
    whereSql,
    "WHERE s.department_id = ? AND (s.first_name LIKE ? ESCAPE '\\\\' OR s.email LIKE ? ESCAPE '\\\\')"
  );
  assert.deepEqual(params, [3, '%100\\%\\_test\\\\user%', '%100\\%\\_test\\\\user%']);
});
