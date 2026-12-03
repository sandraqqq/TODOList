import { useEffect, useRef, useState } from 'react';
import { ImagePlus, LoaderCircle, X } from 'lucide-react';
import styles from './NoteEditor.module.css';

export default function StickerUpload({ stickers, onAdd, onBusyChange }) {
  const inputRef = useRef(null);
  const workerRef = useRef(null);
  const timeoutRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => () => {
    workerRef.current?.terminate();
    clearTimeout(timeoutRef.current);
  }, []);

  function finish() {
    workerRef.current?.terminate();
    workerRef.current = null;
    clearTimeout(timeoutRef.current);
    setBusy(false);
    onBusyChange(false);
  }

  async function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || workerRef.current) return;
    setError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setError('Выберите фото в формате JPG, PNG или WebP.'); return; }
    if (file.size > 10 * 1024 * 1024) { setError('Размер фото ограничен 10 МБ.'); return; }
    if (stickers.length >= 6) { setError('В заметке можно разместить до 6 стикеров.'); return; }
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') {
      setError('Для удаления фона нужен современный браузер с поддержкой обработки изображений.'); return;
    }
    setBusy(true);
    onBusyChange(true);
    setStatus('Подготавливаем фото…');
    try {
      const worker = new Worker(new URL('./sticker.worker.js', import.meta.url), { type: 'module' });
      workerRef.current = worker;
      timeoutRef.current = setTimeout(() => { finish(); setError('Обработка заняла слишком много времени. Проверьте интернет и попробуйте ещё раз.'); }, 240000);
      worker.onerror = () => { finish(); setError('Не удалось запустить обработку фото. Обновите страницу или попробуйте другой браузер.'); };
      worker.onmessage = async ({ data }) => {
        if (workerRef.current !== worker) return;
        if (data.type === 'progress') setStatus(data.message);
        if (data.type === 'error') { finish(); setError(data.message); }
        if (data.type === 'done') {
          try {
            const image = await new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result);
              reader.onerror = reject;
              reader.readAsDataURL(data.image);
            });
            if (workerRef.current !== worker) return;
            const totalBytes = stickers.reduce((sum, item) => sum + item.image.length * 0.75, 0) + data.image.size;
            if (totalBytes > 4 * 1024 * 1024) throw new Error('Недостаточно места для стикера. Удалите один из добавленных.');
            onAdd({ id: crypto.randomUUID(), name: file.name.slice(0, 200), image, x: 0.1 + stickers.length * 0.06, y: 0.1, width: 0.23, aspectRatio: data.aspectRatio });
            finish();
          } catch (err) { if (workerRef.current === worker) { finish(); setError(err.message || 'Не удалось прочитать стикер.'); } }
        }
      };
      worker.postMessage(file);
    } catch { finish(); setError('Не удалось запустить обработку изображения.'); }
  }

  return <div className={styles.stickerUpload}>
    <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className={styles.fileInput} aria-label="Фото для стикера" onChange={upload} disabled={busy || stickers.length >= 6} />
    <div><button type="button" className={styles.uploadButton} disabled={busy || stickers.length >= 6} onClick={() => inputRef.current?.click()}><ImagePlus size={18} />Стикер из фото</button><span>{stickers.length} / 6</span></div>
    {busy ? <div className={styles.processing}><span role="status"><LoaderCircle size={16} className={styles.spinner} />{status}</span><button type="button" onClick={finish} aria-label="Отменить обработку фото"><X size={17} />Отмена</button></div>
      : <p>Выберите фото — фон удалится автоматически. JPG, PNG или WebP, до 10 МБ. Первая обработка может занять больше времени.</p>}
    {error && <p className={styles.stickerError} role="alert">{error}</p>}
  </div>;
}
