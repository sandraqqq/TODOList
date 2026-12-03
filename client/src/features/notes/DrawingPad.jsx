import { useRef, useState } from "react";
import { PenLine, Pencil, Undo2, Eraser, Trash2 } from "lucide-react";
import StickerLayer from './StickerLayer';
import { stickerBounds } from './stickerGeometry';
import styles from "./NoteEditor.module.css";

const INKS = ["#41405f", "#7b6bab", "#58776a", "#b26b64", "#6686aa"];

export function DrawingPreview({ strokes, stickers = [], className }) {
  return (
    <svg
      viewBox="0 0 800 360"
      className={className}
      aria-label="Рисунок в заметке"
      role="img"
    >
      {strokes.map((stroke, index) => (
        <Stroke key={index} stroke={stroke} />
      ))}
      <StickerLayer stickers={stickers} />
    </svg>
  );
}

function Stroke({ stroke }) {
  const opacity = stroke.tool === "pencil" ? 0.5 : 1;
  if (stroke.points.length === 1)
    return (
      <circle
        cx={stroke.points[0][0] * 800}
        cy={stroke.points[0][1] * 360}
        r={stroke.width / 2}
        fill={stroke.color}
        opacity={opacity}
      />
    );
  return (
    <polyline
      points={stroke.points.map(([x, y]) => `${x * 800},${y * 360}`).join(" ")}
      fill="none"
      stroke={stroke.color}
      strokeWidth={stroke.width}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
}

export default function DrawingPad({ strokes, onChange, stickers = [], onStickersChange }) {
  const [tool, setTool] = useState("pen");
  const [color, setColor] = useState(INKS[0]);
  const [width, setWidth] = useState(3);
  const [error, setError] = useState("");
  const active = useRef(null);
  const stickerDrag = useRef(null);
  const [selectedId, setSelectedId] = useState(null);
  const selected = stickers.find((sticker) => sticker.id === selectedId);
  const areaRef = useRef(null);

  function point(event) {
    const rect = areaRef.current.getBoundingClientRect();
    return [
      Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
    ];
  }

  function start(event) {
    if (event.button !== 0 || active.current !== null || stickerDrag.current) return;
    setSelectedId(null);
    if (
      strokes.length >= 300 ||
      strokes.reduce((sum, stroke) => sum + stroke.points.length, 0) >= 57000
    ) {
      setError(
        "На холсте много штрихов. Удалите лишнее или создайте новую заметку.",
      );
      return;
    }
    event.preventDefault();
    active.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    const first = point(event);
    onChange((current) => [
      ...current,
      {
        tool,
        color,
        width: tool === "pencil" ? width * 0.75 : width,
        points: [first],
      },
    ]);
    setError("");
  }

  function move(event) {
    if (stickerDrag.current?.pointerId === event.pointerId) {
      const currentPoint = point(event);
      const drag = stickerDrag.current;
      onStickersChange((current) => current.map((sticker) => {
        if (sticker.id !== drag.id) return sticker;
        const next = { ...sticker, x: drag.x + currentPoint[0] - drag.start[0], y: drag.y + currentPoint[1] - drag.start[1] };
        const bounds = stickerBounds(next);
        return { ...next, x: bounds.x, y: bounds.y };
      }));
      return;
    }
    if (active.current !== event.pointerId) return;
    const nextPoint = point(event);
    onChange((current) => {
      const last = current.at(-1);
      if (!last || last.points.length >= 3000) return current;
      const previous = last.points.at(-1);
      if (
        Math.hypot(previous[0] - nextPoint[0], previous[1] - nextPoint[1]) <
        0.002
      )
        return current;
      return [
        ...current.slice(0, -1),
        { ...last, points: [...last.points, nextPoint] },
      ];
    });
  }

  function stop(event) {
    if (stickerDrag.current?.pointerId === event.pointerId) {
      stickerDrag.current = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      return;
    }
    if (active.current !== event.pointerId) return;
    active.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function startSticker(event, sticker) {
    event.stopPropagation();
    if (event.button !== 0 || active.current !== null || stickerDrag.current) return;
    event.preventDefault();
    setSelectedId(sticker.id);
    const bounds = stickerBounds(sticker);
    stickerDrag.current = { id: sticker.id, pointerId: event.pointerId, start: point(event), x: bounds.x, y: bounds.y };
    areaRef.current.setPointerCapture(event.pointerId);
  }

  function resizeSticker(value) {
    onStickersChange((current) => current.map((sticker) => {
      if (sticker.id !== selectedId) return sticker;
      const next = { ...sticker, width: Number(value) / 100 };
      const bounds = stickerBounds(next);
      return { ...next, x: bounds.x, y: bounds.y };
    }));
  }

  return (
    <div className={styles.drawingSection}>
      <div className={styles.tools} aria-label="Инструменты рисования">
        <div className={styles.toolGroup}>
          <button
            type="button"
            aria-pressed={tool === "pen"}
            onClick={() => setTool("pen")}
          >
            <PenLine size={17} />
            Ручка
          </button>
          <button
            type="button"
            aria-pressed={tool === "pencil"}
            onClick={() => setTool("pencil")}
          >
            <Pencil size={17} />
            Карандаш
          </button>
        </div>
        <div className={styles.inks} aria-label="Цвет линии">
          {INKS.map((ink, i) => (
            <button
              key={ink}
              type="button"
              aria-label={
                ["Графитовый", "Сиреневый", "Зелёный", "Терракотовый", "Синий"][
                  i
                ]
              }
              aria-pressed={color === ink}
              style={{ "--swatch": ink }}
              onClick={() => setColor(ink)}
            />
          ))}
        </div>
        <label className={styles.widthLabel}>
          Толщина
          <input
            type="range"
            min="2"
            max="10"
            value={width}
            onChange={(event) => setWidth(Number(event.target.value))}
          />
        </label>
        <button
          type="button"
          disabled={!strokes.length}
          aria-label="Отменить последний штрих"
          onClick={() => onChange((current) => current.slice(0, -1))}
        >
          <Undo2 size={17} />
        </button>
        <button
          type="button"
          disabled={!strokes.length}
          onClick={() => {
            if (window.confirm("Очистить рисунок?")) onChange([]);
          }}
        >
          <Eraser size={17} />
          Очистить
        </button>
      </div>
      <svg
        ref={areaRef}
        className={styles.canvas}
        viewBox="0 0 800 360"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={stop}
        onPointerCancel={stop}
        onLostPointerCapture={() => {
          active.current = null;
          stickerDrag.current = null;
        }}
        aria-label="Холст для рисования ручкой или карандашом"
      >
        {strokes.map((stroke, index) => (
          <Stroke key={index} stroke={stroke} />
        ))}
        <StickerLayer stickers={stickers} selectedId={selectedId} onPointerDown={startSticker} />
      </svg>
      {stickers.length > 0 && <div className={styles.stickerControls}>
        <div className={styles.stickerThumbnails}>{stickers.map((sticker) => <button key={sticker.id} type="button" aria-label={'Выбрать стикер: ' + sticker.name} aria-pressed={selectedId === sticker.id} onClick={() => setSelectedId(sticker.id)}><img src={sticker.image} alt="" /></button>)}</div>
        {selected ? <>
          <label>Размер<input type="range" min="2" max="80" value={Math.round(selected.width * 100)} onChange={(event) => resizeSticker(event.target.value)} /></label>
          <button type="button" onClick={() => { onStickersChange((current) => current.filter((sticker) => sticker.id !== selectedId)); setSelectedId(null); }}><Trash2 size={16} />Удалить стикер</button>
          <div className={styles.positionControls}><label>По горизонтали<input type="range" min="0" max="100" value={Math.round(stickerBounds(selected).x * 100)} onChange={(event) => onStickersChange((current) => current.map((sticker) => sticker.id === selectedId ? { ...sticker, x: Number(event.target.value) / 100 } : sticker))} /></label><label>По вертикали<input type="range" min="0" max="100" value={Math.round(stickerBounds(selected).y * 100)} onChange={(event) => onStickersChange((current) => current.map((sticker) => sticker.id === selectedId ? { ...sticker, y: Number(event.target.value) / 100 } : sticker))} /></label></div>
        </> : <span>Выберите стикер, чтобы изменить размер или удалить его.</span>}
      </div>}
      {error && (
        <p className={styles.error} role="status">
          {error}
        </p>
      )}
    </div>
  );
}
