const express = require('express');
const controller = require('../controllers/departmentController');

const router = express.Router();

router.get('/options', controller.options);
router.get('/', controller.list);
router.get('/:id', controller.getById);
router.post('/', controller.create);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);

module.exports = router;
