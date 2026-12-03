const sharp = require('sharp');
const { validateStickers } = require('../utils/validateWorkspace');

async function normalizeStickers(stickers) {
  const result = [];
  for (const sticker of stickers) {
    try {
      const input = Buffer.from(sticker.image.split(',')[1], 'base64');
      const { data, info } = await sharp(input, { limitInputPixels: 1024 * 1024, animated: false })
        .ensureAlpha().png().toBuffer({ resolveWithObject: true });
      result.push({ ...sticker, image: 'data:image/png;base64,' + data.toString('base64'), aspectRatio: info.width / info.height });
    } catch {
      throw Object.assign(new Error('Не удалось прочитать изображение стикера. Загрузите фото заново.'), { status: 400 });
    }
  }
  validateStickers(result);
  return result;
}

module.exports = { normalizeStickers };
