import { useEffect, useRef, useState } from "react";
import { X, Check, NotebookPen, LoaderCircle } from "lucide-react";
import DrawingPad from "./DrawingPad";
import StickerUpload from "./StickerUpload";
import { NOTE_FONTS, noteFontStyle } from './noteFonts';
import styles from "./NoteEditor.module.css";

const COLORS = [
  ["lavender", "Лаванда"],
  ["peach", "Персик"],
  ["mint", "Мята"],
  ["blue", "Небо"],
  ["rose", "Роза"],
];

export default function NoteEditor({ note, onSave, onClose }) {
  const dialogRef = useRef(null);
  const [title, setTitle] = useState(note?.title || "");
  const [content, setContent] = useState(note?.content || "");
  const [font, setFont] = useState(note?.font || 'sans');
  const [color, setColor] = useState(note?.color || "lavender");
  const [drawing, setDrawing] = useState(note?.drawing || []);
  const [stickers, setStickers] = useState(note?.stickers || []);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const dirty =
    title !== (note?.title || "") ||
    content !== (note?.content || "") ||
    font !== (note?.font || 'sans') ||
    color !== (note?.color || "lavender") ||
    JSON.stringify(drawing) !== JSON.stringify(note?.drawing || []) ||
    JSON.stringify(stickers) !== JSON.stringify(note?.stickers || []) || processing;

  useEffect(() => {
    dialogRef.current.showModal();
  }, []);

  useEffect(() => {
    function beforeUnload(event) {
      if (dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);

  function close() {
    if (
      !saving &&
      (!dirty || window.confirm("Закрыть заметку без сохранения изменений?"))
    )
      onClose();
  }

  async function submit(event) {
    event.preventDefault();
    if (!title.trim() || saving || processing) return;
    setSaving(true);
    setError("");
    try {
      await onSave({ title: title.trim(), content, color, drawing, stickers, font });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="note-editor-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <form onSubmit={submit}>
        <header className={styles.header}>
          <div>
            <NotebookPen size={20} />
            <h2 id="note-editor-title">
              {note ? "Редактировать заметку" : "Новая заметка"}
            </h2>
          </div>
          <button
            type="button"
            className={styles.iconButton}
            aria-label="Закрыть редактор"
            disabled={saving}
            onClick={close}
          >
            <X size={20} />
          </button>
        </header>
        <fieldset disabled={saving} className={styles.fields}>
          <label htmlFor="note-title">Название</label>
          <input
            id="note-title"
            className={styles.titleInput}
            style={noteFontStyle(font)}
            autoFocus
            required
            maxLength={200}
            placeholder="О чём эта заметка?"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <fieldset className={styles.fontPicker}>
            <legend>Шрифт заметки</legend>
            <div className={styles.fontOptions}>
              {NOTE_FONTS.map((option) => <label key={option.id} className={styles.fontOption}>
                <input type="radio" name="note-font" value={option.id} checked={font === option.id} onChange={() => setFont(option.id)} />
                <span><strong style={noteFontStyle(option.id)}>Аа Бб</strong><small>{option.name}</small></span>
              </label>)}
            </div>
          </fieldset>
          <label htmlFor="note-content">Ваши мысли</label>
          <textarea
            id="note-content"
            className={font === 'handwritten' ? styles.handwritten : undefined}
            style={noteFontStyle(font)}
            rows={5}
            maxLength={20000}
            placeholder="Идеи, планы, слова, которые хочется сохранить…"
            value={content}
            onChange={(event) => setContent(event.target.value)}
          />
          <div className={styles.colors}>
            <span>Цвет обложки</span>
            {COLORS.map(([value, name]) => (
              <button
                type="button"
                key={value}
                className={styles[value]}
                aria-label={name}
                aria-pressed={color === value}
                onClick={() => setColor(value)}
              >
                {color === value && <Check size={16} />}
              </button>
            ))}
          </div>
          <div className={styles.drawingTitle}>
          </div>
          <StickerUpload stickers={stickers} onAdd={(sticker) => setStickers((current) => [...current, sticker])} onBusyChange={setProcessing} />
          <DrawingPad strokes={drawing} onChange={setDrawing} stickers={stickers} onStickersChange={setStickers} />
        </fieldset>
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        <footer className={styles.footer}>
          <button
            type="button"
            className={styles.cancel}
            disabled={saving}
            onClick={close}
          >
            Отмена
          </button>
          <button
            type="submit"
            className={styles.save}
            disabled={saving || processing || !title.trim()}
          >
            {saving ? (
              <LoaderCircle size={17} className={styles.spinner} />
            ) : (
              <Check size={17} />
            )}
            {saving ? "Сохраняем…" : "Сохранить заметку"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
