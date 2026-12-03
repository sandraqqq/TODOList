const express = require('express');
const taskController = require('../controllers/taskController');
const noteController = require('../controllers/noteController');
const { UUID } = require('../utils/validateWorkspace');

const router = express.Router();
const handle = (action) => (req, res, next) =>
  Promise.resolve(action(req, res)).catch(next);

function validateId(req, res, next, id) {
  if (!UUID.test(id)) {
    return res.status(400).json({ message: 'Некорректный идентификатор.' });
  }
  return next();
}

router.param('taskId', validateId);
router.param('noteId', validateId);

router.get('/tasks', handle(taskController.getTasks));
router.post('/tasks', handle(taskController.createTask));
router.patch('/tasks/:taskId', handle(taskController.updateTask));
router.delete('/tasks/:taskId', handle(taskController.deleteTask));

router.get('/notes', handle(noteController.getNotes));
router.post('/notes', handle(noteController.createNote));
router.patch('/notes/:noteId', handle(noteController.updateNote));
router.delete('/notes/:noteId', handle(noteController.deleteNote));

module.exports = router;
