const asyncHandler = require('../utils/asyncHandler');
const { parsePositiveInt } = require('../validators/commonValidator');
const { validateDepartmentPayload } = require('../validators/departmentValidator');
const departmentService = require('../services/departmentService');

const list = asyncHandler(async (req, res) => {
  const result = await departmentService.listDepartments(req.query);
  res.json({ success: true, data: result.items, meta: result.meta });
});

const options = asyncHandler(async (_req, res) => {
  const items = await departmentService.listDepartmentOptions();
  res.json({ success: true, data: items });
});

const getById = asyncHandler(async (req, res) => {
  const id = parsePositiveInt(req.params.id, 'department id');
  const item = await departmentService.getDepartmentById(id);
  res.json({ success: true, data: item });
});

const create = asyncHandler(async (req, res) => {
  const validated = validateDepartmentPayload(req.body);
  const created = await departmentService.createDepartment(validated);
  res.status(201).json({ success: true, data: created });
});

const update = asyncHandler(async (req, res) => {
  const id = parsePositiveInt(req.params.id, 'department id');
  const validated = validateDepartmentPayload(req.body);
  const updated = await departmentService.updateDepartment(id, validated);
  res.json({ success: true, data: updated });
});

const remove = asyncHandler(async (req, res) => {
  const id = parsePositiveInt(req.params.id, 'department id');
  const result = await departmentService.deleteDepartment(id);
  res.json({ success: true, data: result });
});

module.exports = { list, options, getById, create, update, remove };
