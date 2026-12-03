const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const sharp = require('sharp');
const app = require('../../src/app');
const { sequelize, Task, Note } = require('../../db/models');

test('PostgreSQL API: task and note CRUD, persistence and validation', async () => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  let taskId;
  let noteId;
  const send = async (path, method = 'GET', body) => {
    const response = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, data: response.status === 204 ? null : await response.json() };
  };
  try {
    await sequelize.authenticate();
    const created = await send('/tasks', 'POST', { title: '  Integration task  ' });
    assert.equal(created.status, 201);
    taskId = created.data.id;
    assert.equal(created.data.title, 'Integration task');
    assert.equal(created.data.completed, false);
    const completed = await send('/tasks/' + taskId, 'PATCH', { completed: true });
    assert.equal(completed.status, 200);
    assert.equal(completed.data.completed, true);
    assert.equal((await Task.findByPk(taskId)).completed, true);
    const reloaded = await send('/tasks');
    assert.equal(reloaded.data.find((item) => item.id === taskId).completed, true);

    const drawing = [{ tool: 'pencil', color: '#58776a', width: 2, points: [[0.1, 0.2], [0.6, 0.8]] }];
    const png = await sharp({ create: { width: 8, height: 8, channels: 4, background: { r: 100, g: 50, b: 200, alpha: 0.5 } } }).png().toBuffer();
    const sticker = { id: randomUUID(), name: 'Test photo', image: 'data:image/png;base64,' + png.toString('base64'), x: 0.1, y: 0.2, width: 0.25, aspectRatio: 1 };
    const note = await send('/notes', 'POST', { title: 'Integration note', content: 'Saved text', color: 'mint', drawing, stickers: [sticker] });
    assert.equal(note.status, 201);
    assert.equal(note.data.font, 'sans');
    noteId = note.data.id;
    assert.deepEqual((await Note.findByPk(noteId)).drawing, drawing);
    assert.equal((await Note.findByPk(noteId)).stickers[0].id, sticker.id);
    const updated = await send('/notes/' + noteId, 'PATCH', { title: 'Updated note', content: 'Changed', color: 'rose', font: 'handwritten' });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.font, 'handwritten');
    assert.equal((await Note.findByPk(noteId)).font, 'handwritten');
    assert.deepEqual(updated.data.drawing, drawing);
    assert.equal(updated.data.stickers[0].id, sticker.id);
    const noteList = await send('/notes');
    assert.equal(noteList.data.find((item) => item.id === noteId).content, 'Changed');
    assert.equal(noteList.data.find((item) => item.id === noteId).font, 'handwritten');
    const savedSticker = noteList.data.find((item) => item.id === noteId).stickers[0];
    assert.equal(savedSticker.x, 0.1);
    assert.equal((await sharp(Buffer.from(savedSticker.image.split(',')[1], 'base64')).metadata()).hasAlpha, true);
    const moved = await send('/notes/' + noteId, 'PATCH', { stickers: [{ ...savedSticker, x: 0.5, width: 0.4 }] });
    assert.equal(moved.status, 200);
    assert.equal((await Note.findByPk(noteId)).stickers[0].x, 0.5);
    assert.equal((await Note.findByPk(noteId)).stickers[0].width, 0.4);
    const cleared = await send('/notes/' + noteId, 'PATCH', { drawing: [] });
    assert.deepEqual(cleared.data.drawing, []);
    const removed = await send('/notes/' + noteId, 'PATCH', { stickers: [] });
    assert.deepEqual(removed.data.stickers, []);

    assert.equal((await send('/tasks', 'POST', { title: ' ' })).status, 400);
    assert.equal((await send('/tasks/' + taskId, 'PATCH', { completed: 'true' })).status, 400);
    assert.equal((await send('/notes', 'POST', { title: 'Bad', drawing: [{ invalid: true }] })).status, 400);
    assert.equal((await send('/tasks/not-a-uuid', 'DELETE')).status, 400);
    assert.equal((await send('/notes/' + randomUUID(), 'PATCH', { title: 'Missing' })).status, 404);
    assert.equal((await send('/auth/signup', 'POST', {})).status, 404);

    assert.equal((await send('/tasks/' + taskId, 'DELETE')).status, 204);
    assert.equal(await Task.findByPk(taskId), null);
    assert.equal((await send('/notes/' + noteId, 'DELETE')).status, 204);
    assert.equal(await Note.findByPk(noteId), null);
  } finally {
    if (taskId) await Task.destroy({ where: { id: taskId } });
    if (noteId) await Note.destroy({ where: { id: noteId } });
    await new Promise((resolve) => server.close(resolve));
    await sequelize.close();
  }
});
