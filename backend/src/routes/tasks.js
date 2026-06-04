const express = require('express');
const router = express.Router();
const {
  getTasks, getTaskById, createTask, updateTask, deleteTask,
} = require('../controllers/tasksController');
const { requireAuth } = require('../middleware/auth');
const { validate, createTaskSchema, updateTaskSchema } = require('../validators/schemas');

// All task routes require authentication
router.use(requireAuth);

// GET  /tasks  (supports ?team_id= &assigned_to= &status= &priority= &search=)
router.get('/', getTasks);

// GET  /tasks/:id
router.get('/:id', getTaskById);

// POST /tasks
router.post('/', validate(createTaskSchema), createTask);

// PUT  /tasks/:id
router.put('/:id', validate(updateTaskSchema), updateTask);

// DELETE /tasks/:id
router.delete('/:id', deleteTask);

module.exports = router;
