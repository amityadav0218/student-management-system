const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { translateDatabaseError, ConflictError, BadRequestError } = require('../src/utils/errors');
const { createApp } = require('../src/app');

function requestJson(port, method, path, body = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: payload
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
          : {},
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          let parsed = null;
          try {
            parsed = JSON.parse(raw);
          } catch {
            parsed = raw;
          }
          resolve({ status: res.statusCode, body: parsed });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

test('translateDatabaseError maps MySQL relational and unique error codes', () => {
  const dupEmail = translateDatabaseError({
    code: 'ER_DUP_ENTRY',
    sqlMessage: "Duplicate entry 'a@b.com' for key 'students.uq_students_email'",
  });
  assert.ok(dupEmail instanceof ConflictError);
  assert.equal(dupEmail.statusCode, 409);
  assert.ok(dupEmail.fieldErrors.email);

  const fkRestrict = translateDatabaseError({ code: 'ER_ROW_IS_REFERENCED_2' });
  assert.ok(fkRestrict instanceof ConflictError);
  assert.equal(fkRestrict.statusCode, 409);

  const missingParent = translateDatabaseError({ code: 'ER_NO_REFERENCED_ROW_2' });
  assert.ok(missingParent instanceof BadRequestError);
  assert.equal(missingParent.statusCode, 400);
});

test('Express app serves health, frontend HTML, 404 API, and 422 validation errors', async () => {
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const { port } = server.address();

    const health = await requestJson(port, 'GET', '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.success, true);
    assert.equal(health.body.status, 'ok');

    const unknownApi = await requestJson(port, 'GET', '/api/non-existent');
    assert.equal(unknownApi.status, 404);
    assert.equal(unknownApi.body.success, false);

    const invalidStudentId = await requestJson(port, 'GET', '/api/students/abc');
    assert.equal(invalidStudentId.status, 400);
    assert.equal(invalidStudentId.body.error.code, 'BAD_REQUEST');

    const invalidCreate = await requestJson(port, 'POST', '/api/students', {
      student_number: '',
      email: 'bad-email',
      gpa: 9.9,
    });
    assert.equal(invalidCreate.status, 422);
    assert.equal(invalidCreate.body.error.code, 'VALIDATION_ERROR');
    assert.ok(invalidCreate.body.error.fieldErrors.student_number);
    assert.ok(invalidCreate.body.error.fieldErrors.email);
    assert.ok(invalidCreate.body.error.fieldErrors.gpa);

    const homeHtml = await requestJson(port, 'GET', '/');
    assert.equal(homeHtml.status, 200);
    assert.ok(String(homeHtml.body).includes('AcadCore Enterprise'));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
