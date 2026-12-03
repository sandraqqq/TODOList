const { Task } = require('../../db/models');
const { validateBody } = require('../utils/validateWorkspace');

async function getTasks(req, res) {
  const tasks = await Task.findAll({
    order: [['createdAt', 'DESC'], ['id', 'ASC']],
  });
  return res.json(tasks);
}

async function createTask(req, res) {
  const values = validateBody(req.body, 'task');
  const task = await Task.create(values);
  return res.status(201).json(task);
}

async function updateTask(req, res) {
  const values = validateBody(req.body, 'task', true);
  const [count, rows] = await Task.update(values, {
    where: { id: req.params.taskId },
    returning: true,
  });
  if (!count) return res.status(404).json({ message: 'Запись не найдена.' });
  return res.json(rows[0]);
}

async function deleteTask(req, res) {
  const count = await Task.destroy({ where: { id: req.params.taskId } });
  if (!count) return res.status(404).json({ message: 'Запись не найдена.' });
  return res.status(204).end();
}

module.exports = { getTasks, createTask, updateTask, deleteTask };
