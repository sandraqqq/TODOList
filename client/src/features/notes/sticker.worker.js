import { removeBackground } from '@imgly/background-removal';

const scope = globalThis;
const userError = (message) => Object.assign(new Error(message), { userFacing: true });

scope.onmessage = async ({ data: file }) => {
  try {
    scope.postMessage({ type: 'progress', message: 'Подготавливаем фото…' });
    const bitmap = await createImageBitmap(file);
    if (bitmap.width * bitmap.height > 25000000) {
      bitmap.close();
      throw userError('Выберите фото размером до 25 мегапикселей.');
    }
    const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
    const canvas = new OffscreenCanvas(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const input = await canvas.convertToBlob({ type: 'image/png' });
    let downloadCompleted = false;
    const blob = await removeBackground(input, {
      publicPath: new URL('/background-removal/', scope.location.origin).href,
      model: 'isnet_quint8', device: 'cpu', proxyToWorker: false,
      output: { format: 'image/png', quality: 1 },
      progress(key, current, total) {
        if (key.startsWith('fetch:')) {
          scope.postMessage({ type: 'progress', message: current < total ? 'Загружаем обработчик фото… ' + Math.round(current / total * 100) + '%' : 'Удаляем фон…' });
        } else if (!downloadCompleted) {
          downloadCompleted = true;
          scope.postMessage({ type: 'progress', message: 'Удаляем фон…' });
        }
      },
    });
    scope.postMessage({ type: 'progress', message: 'Создаём стикер…' });
    const cutout = await createImageBitmap(blob);
    const cutoutCanvas = new OffscreenCanvas(cutout.width, cutout.height);
    const ctx = cutoutCanvas.getContext('2d');
    ctx.drawImage(cutout, 0, 0);
    cutout.close();
    const pixels = ctx.getImageData(0, 0, cutoutCanvas.width, cutoutCanvas.height).data;
    let left = cutoutCanvas.width, top = cutoutCanvas.height, right = -1, bottom = -1;
    for (let y = 0; y < cutoutCanvas.height; y++) {
      for (let x = 0; x < cutoutCanvas.width; x++) {
        if (pixels[(y * cutoutCanvas.width + x) * 4 + 3] > 16) {
          left = Math.min(left, x); right = Math.max(right, x);
          top = Math.min(top, y); bottom = Math.max(bottom, y);
        }
      }
    }
    if (right < left) throw userError('Не удалось выделить объект. Попробуйте фото, где объект хорошо отделён от фона.');
    const width = right - left + 1, height = bottom - top + 1;
    const paddedWidth = Math.max(width + 16, (height + 16) / 20);
    const paddedHeight = Math.max(height + 16, (width + 16) / 20);
    const outputScale = Math.min(1, 512 / Math.max(paddedWidth, paddedHeight));
    const output = new OffscreenCanvas(Math.max(1, Math.round(paddedWidth * outputScale)), Math.max(1, Math.round(paddedHeight * outputScale)));
    output.getContext('2d').drawImage(cutoutCanvas, left, top, width, height,
      (output.width - width * outputScale) / 2, (output.height - height * outputScale) / 2, width * outputScale, height * outputScale);
    const image = await output.convertToBlob({ type: 'image/png' });
    if (image.size > 1024 * 1024) throw userError('Стикер получился слишком большим. Попробуйте другое фото.');
    scope.postMessage({ type: 'done', image, aspectRatio: output.width / output.height });
  } catch (error) {
    scope.postMessage({ type: 'error', message: error.userFacing ? error.message : 'Не удалось создать стикер. Проверьте подключение к сайту или выберите другое фото.' });
  }
};
