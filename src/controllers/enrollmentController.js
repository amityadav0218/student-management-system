const asyncHandler = require('../utils/asyncHandler');
const { parsePositiveInt } = require('../validators/commonValidator');
const { validateEnrollmentPayload } = require('../validators/enrollmentValidator');
const enrollmentService = require('../services/enrollmentService');

const list = asyncHandler(async (req, res) => {
  const result = await enrollmentService.listEnrollments(req.query);
  res.json({ success: true, data: result.items, meta: result.meta });
});

const getById = asyncHandler(async (req, res) => {
  const id = parsePositiveInt(req.params.id, 'enrollment id');
  const item = await enrollmentService.getEnrollmentById(id);
  res.json({ success: true, data: item });
});

const create = asyncHandler(async (req, res) => {
  const validated = validateEnrollmentPayload(req.body);
  const created = await enrollmentService.createEnrollment(validated);
  res.status(201).json({ success: true, data: created });
});

const update = asyncHandler(async (req, res) => {
  const id = parsePositiveInt(req.params.id, 'enrollment id');
  const validated = validateEnrollmentPayload(req.body);
  const updated = await enrollmentService.updateEnrollment(id, validated);
  res.json({ success: true, data: updated });
});

const remove = asyncHandler(async (req, res) => {
  const id = parsePositiveInt(req.params.id, 'enrollment id');
  const result = await enrollmentService.deleteEnrollment(id);
  res.json({ success: true, data: result });
});

module.exports = { list, getById, create, update, remove };
