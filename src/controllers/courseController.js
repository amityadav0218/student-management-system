const asyncHandler = require('../utils/asyncHandler');
const { parsePositiveInt } = require('../validators/commonValidator');
const { validateCoursePayload } = require('../validators/courseValidator');
const courseService = require('../services/courseService');

const list = asyncHandler(async (req, res) => {
  const result = await courseService.listCourses(req.query);
  res.json({ success: true, data: result.items, meta: result.meta });
});

const options = asyncHandler(async (_req, res) => {
  const items = await courseService.listCourseOptions();
  res.json({ success: true, data: items });
});

const getById = asyncHandler(async (req, res) => {
  const id = parsePositiveInt(req.params.id, 'course id');
  const item = await courseService.getCourseById(id);
  res.json({ success: true, data: item });
});

const create = asyncHandler(async (req, res) => {
  const validated = validateCoursePayload(req.body);
  const created = await courseService.createCourse(validated);
  res.status(201).json({ success: true, data: created });
});

const update = asyncHandler(async (req, res) => {
  const id = parsePositiveInt(req.params.id, 'course id');
  const validated = validateCoursePayload(req.body);
  const updated = await courseService.updateCourse(id, validated);
  res.json({ success: true, data: updated });
});

const remove = asyncHandler(async (req, res) => {
  const id = parsePositiveInt(req.params.id, 'course id');
  const result = await courseService.deleteCourse(id);
  res.json({ success: true, data: result });
});

module.exports = { list, options, getById, create, update, remove };
