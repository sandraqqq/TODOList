const NOTE_COLORS = ['lavender', 'peach', 'mint', 'blue', 'rose'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function badRequest(message) {
  return Object.assign(new Error(message), { status: 400 });
}

function validateDrawing(drawing) {
  if (!Array.isArray(drawing) || drawing.length > 300) throw badRequest('В рисунке может быть не более 300 штрихов.');
  let total = 0;
  for (const stroke of drawing) {
    if (!stroke || !['pen', 'pencil'].includes(stroke.tool) ||
        typeof stroke.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(stroke.color) || !Number.isFinite(stroke.width) ||
        stroke.width < 1 || stroke.width > 12 || !Array.isArray(stroke.points) ||
        stroke.points.length < 1 || stroke.points.length > 3000) throw badRequest('Некорректный штрих рисунка.');
    total += stroke.points.length;
    for (const point of stroke.points) {
      if (!Array.isArray(point) || point.length !== 2 || point.some((n) => !Number.isFinite(n) || n < 0 || n > 1)) {
        throw badRequest('Некорректные координаты рисунка.');
      }
    }
  }
  if (total > 60000) throw badRequest('Рисунок слишком большой. Создайте ещё одну заметку.');
}

function validateStickers(stickers) {
  if (!Array.isArray(stickers) || stickers.length > 6) throw badRequest('В заметке может быть не более 6 стикеров.');
  const ids = new Set();
  let total = 0;
  for (const sticker of stickers) {
    if (!sticker || typeof sticker.id !== 'string' || !UUID.test(sticker.id) || ids.has(sticker.id) ||
        typeof sticker.name !== 'string' || sticker.name.length > 200 ||
        !Number.isFinite(sticker.x) || sticker.x < 0 || sticker.x > 1 ||
        !Number.isFinite(sticker.y) || sticker.y < 0 || sticker.y > 1 ||
        !Number.isFinite(sticker.width) || sticker.width < 0.02 || sticker.width > 0.8 ||
        !Number.isFinite(sticker.aspectRatio) || sticker.aspectRatio < 0.05 || sticker.aspectRatio > 20 ||
        typeof sticker.image !== 'string' || !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(sticker.image)) {
      throw badRequest('Некорректные данные стикера.');
    }
    const bytes = Buffer.from(sticker.image.slice('data:image/png;base64,'.length), 'base64');
    if (bytes.length > 1024 * 1024 || bytes.length < 33 ||
        bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
        bytes.subarray(12, 16).toString('ascii') !== 'IHDR' ||
        bytes.readUInt32BE(16) < 1 || bytes.readUInt32BE(16) > 1024 ||
        bytes.readUInt32BE(20) < 1 || bytes.readUInt32BE(20) > 1024) {
      throw badRequest('Стикер должен быть PNG до 1 МБ и до 1024 пикселей по каждой стороне.');
    }
    ids.add(sticker.id);
    total += bytes.length;
  }
  if (total > 4 * 1024 * 1024) throw badRequest('Общий размер стикеров ограничен 4 МБ. Удалите один из стикеров.');
}

function validateBody(body, type, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw badRequest('Ожидается объект JSON.');
  const allowed = type === 'task' ? ['title', 'completed'] : ['title', 'content', 'color', 'drawing', 'stickers', 'font'];
  if (Object.keys(body).some((key) => !allowed.includes(key))) throw badRequest('Неизвестное поле.');
  if (!Object.keys(body).length) throw badRequest('Передайте данные для сохранения.');
  const result = {};
  if (!partial || 'title' in body) {
    const max = type === 'task' ? 500 : 200;
    if (typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > max) {
      throw badRequest(`Введите название длиной от 1 до ${max} символов.`);
    }
    result.title = body.title.trim();
  }
  if ('completed' in body) {
    if (typeof body.completed !== 'boolean') throw badRequest('Статус задачи должен быть логическим значением.');
    result.completed = body.completed;
  }
  if ('content' in body) {
    if (typeof body.content !== 'string' || body.content.length > 20000) throw badRequest('Текст заметки ограничен 20 000 символами.');
    result.content = body.content;
  }
  if ('font' in body) {
    if (!['sans', 'serif', 'handwritten', 'mono'].includes(body.font)) throw badRequest('Выберите шрифт из списка.');
    result.font = body.font;
  }
  if ('color' in body) {
    if (!NOTE_COLORS.includes(body.color)) throw badRequest('Выберите цвет заметки из палитры.');
    result.color = body.color;
  }
  if ('drawing' in body) {
    validateDrawing(body.drawing);
    result.drawing = body.drawing;
  }
  if ('stickers' in body) {
    validateStickers(body.stickers);
    result.stickers = body.stickers;
  }
  return result;
}

module.exports = { validateBody, validateDrawing, validateStickers, UUID };
