const { Note } = require('../../db/models');
const { validateBody } = require('../utils/validateWorkspace');
const { normalizeStickers } = require('../services/stickerService');

async function getNotes(req, res) {
  const notes = await Note.findAll({
    order: [['createdAt', 'DESC'], ['id', 'ASC']],
  });
  return res.json(notes);
}

async function createNote(req, res) {
  const values = validateBody(req.body, 'note');
  if (values.stickers) values.stickers = await normalizeStickers(values.stickers);
  const note = await Note.create(values);
  return res.status(201).json(note);
}

async function updateNote(req, res) {
  const values = validateBody(req.body, 'note', true);
  if (values.stickers) values.stickers = await normalizeStickers(values.stickers);
  const [count, rows] = await Note.update(values, {
    where: { id: req.params.noteId },
    returning: true,
  });
  if (!count) return res.status(404).json({ message: 'Запись не найдена.' });
  return res.json(rows[0]);
}

async function deleteNote(req, res) {
  const count = await Note.destroy({ where: { id: req.params.noteId } });
  if (!count) return res.status(404).json({ message: 'Запись не найдена.' });
  return res.status(204).end();
}

module.exports = { getNotes, createNote, updateNote, deleteNote };
