import { stickerBounds } from './stickerGeometry';
import styles from './NoteEditor.module.css';

export default function StickerLayer({ stickers, selectedId, onPointerDown }) {
  return stickers.map((sticker) => {
    const bounds = stickerBounds(sticker);
    return <g key={sticker.id}>
      <image href={sticker.image} x={bounds.x * 800} y={bounds.y * 360} width={bounds.width * 800} height={bounds.height * 360}
        preserveAspectRatio="xMidYMid meet" className={onPointerDown ? styles.stickerImage : styles.stickerPreview}
        onPointerDown={onPointerDown ? (event) => onPointerDown(event, sticker) : undefined}>
        <title>{sticker.name || 'Стикер из фото'}</title>
      </image>
      {selectedId === sticker.id && <rect x={bounds.x * 800} y={bounds.y * 360} width={bounds.width * 800} height={bounds.height * 360} fill="none" stroke="#8672bb" strokeWidth="2" strokeDasharray="5 4" pointerEvents="none" />}
    </g>;
  });
}
