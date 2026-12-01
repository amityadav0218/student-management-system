const asyncHandler = require('../utils/asyncHandler');
const { parsePositiveInt } = require('../validators/commonValidator');
const { validateStudentPayload } = require('../validators/studentValidator');
const studentService = require('../services/studentService');

const list = asyncHandler(async (req, res) => {
  const result = await studentService.listStudents(req.query);
  res.json({ success: true, data: result.items, meta: result.meta });
});

const options = asyncHandler(async (_req, res) => {
  const items = await studentService.listStudentOptions();
  res.json({ success: true, data: items });
});

const getById = asyncHandler(async (req, res) => {
  const id = parsePositiveInt(req.params.id, 'student id');
  const item = await studentService.getStudentById(id);
  res.json({ success: true, data: item });
});

const create = asyncHandler(async (req, res) => {
  const validated = validateStudentPayload(req.body);
  const created = await studentService.createStudent(validated);
  res.status(201).json({ success: true, data: created });
});

const update = asyncHandler(async (req, res) => {
  const id = parsePositiveInt(req.params.id, 'student id');
  const validated = validateStudentPayload(req.body);
  const updated = await studentService.updateStudent(id, validated);
  res.json({ success: true, data: updated });
});

const remove = asyncHandler(async (req, res) => {
  const id = parsePositiveInt(req.params.id, 'student id');
  const result = await studentService.deleteStudent(id);
  res.json({ success: true, data: result });
});

module.exports = { list, options, getById, create, update, remove };
