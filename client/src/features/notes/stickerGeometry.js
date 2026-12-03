export function stickerBounds(sticker) {
  const width = Math.min(sticker.width, 0.8 * 360 / 800 * sticker.aspectRatio);
  const height = width * 800 / (sticker.aspectRatio * 360);
  return {
    width, height,
    x: Math.max(0, Math.min(1 - width, sticker.x)),
    y: Math.max(0, Math.min(1 - height, sticker.y)),
  };
}
