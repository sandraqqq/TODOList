const test = require('node:test');
const assert = require('node:assert/strict');
const { validateBody, validateDrawing } = require('../src/utils/validateWorkspace');
const { normalizeStickers } = require('../src/services/stickerService');
const sharp = require('sharp');

test('stickers validate positions, counts and PNG data; invalid images cannot be saved', async () => {
  const data = await sharp({ create: { width: 8, height: 8, channels: 4, background: { r: 100, g: 100, b: 100, alpha: 0.5 } } }).png().toBuffer();
  const sticker = { id: '0d730003-0000-4000-8000-000000000001', name: 'Photo', image: 'data:image/png;base64,' + data.toString('base64'), x: 0.1, y: 0.2, width: 0.25, aspectRatio: 1 };
  const values = validateBody({ title: 'Sticker note', stickers: [sticker] }, 'note');
  const normalized = await normalizeStickers(values.stickers);
  assert.equal(normalized.length, 1);
  const decoded = await sharp(Buffer.from(normalized[0].image.split(',')[1], 'base64')).metadata();
  assert.equal(decoded.hasAlpha, true);
  for (const stickers of [[{ ...sticker, x: -0.2 }], [{ ...sticker, image: 'data:image/svg+xml;base64,abc' }], [sticker, sticker], Array(7).fill(sticker), [{ ...sticker, width: 2 }]]) {
    assert.throws(() => validateBody({ title: 'Bad', stickers }, 'note'), { status: 400 });
  }
  const truncated = { ...sticker, image: 'data:image/png;base64,' + data.subarray(0, 33).toString('base64') };
  await assert.rejects(() => normalizeStickers([truncated]), { status: 400 });
});

test('task validation trims titles and preserves explicit false', () => {
  assert.deepEqual(validateBody({ title: '  Read  ', completed: false }, 'task'), { title: 'Read', completed: false });
  assert.deepEqual(validateBody({ completed: true }, 'task', true), { completed: true });
});

test('note fonts accept only supported presets', () => {
  for (const font of ['sans', 'serif', 'handwritten', 'mono']) {
    assert.deepEqual(validateBody({ font }, 'note', true), { font });
  }
  for (const font of [null, '', 'unknown', { family: 'Arial' }]) {
    assert.throws(() => validateBody({ font }, 'note', true), { status: 400 });
  }
  assert.throws(() => validateBody({ font: 'serif' }, 'task', true), { status: 400 });
});

test('task validation rejects empty titles, unknown fields and non-boolean status', () => {
  for (const body of [null, [], {}, { title: ' ' }, { title: 'a'.repeat(501) }, { title: 'Read', completed: 'false' }, { title: 'Read', id: 'custom' }]) {
    assert.throws(() => validateBody(body, 'task'), { status: 400 });
  }
});

test('notes support text, cover colors and editable vector strokes', () => {
  const drawing = [{ tool: 'pencil', color: '#58776a', width: 1.5, points: [[0, 0], [1, 1]] }];
  assert.deepEqual(validateBody({ title: 'Idea', content: '', color: 'mint', drawing }, 'note'), { title: 'Idea', content: '', color: 'mint', drawing });
  assert.throws(() => validateBody({ title: 'Idea', color: 'invalid' }, 'note'), { status: 400 });
  assert.throws(() => validateBody({ title: 'Idea', content: 'a'.repeat(20001) }, 'note'), { status: 400 });
});

test('drawing validation rejects malformed strokes and large payloads', () => {
  const stroke = { tool: 'pen', color: '#41405f', width: 3, points: [[0.5, 0.5]] };
  for (const drawing of [null, {}, Array(301).fill(stroke), [{ ...stroke, tool: 'brush' }], [{ ...stroke, color: ['#41405f'] }], [{ ...stroke, width: 0 }], [{ ...stroke, points: [[1.1, 0]] }], [{ ...stroke, points: [] }], [{ ...stroke, points: Array(3001).fill([0, 0]) }], Array(21).fill({ ...stroke, points: Array(3000).fill([0, 0]) })]) {
    assert.throws(() => validateDrawing(drawing), { status: 400 });
  }
});
