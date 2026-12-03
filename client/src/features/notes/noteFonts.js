import '@fontsource/nunito/cyrillic-400.css';
import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/cyrillic-600.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/lora/cyrillic-400.css';
import '@fontsource/lora/latin-400.css';
import '@fontsource/lora/cyrillic-600.css';
import '@fontsource/lora/latin-600.css';
import '@fontsource/caveat/cyrillic-400.css';
import '@fontsource/caveat/latin-400.css';
import '@fontsource/caveat/cyrillic-600.css';
import '@fontsource/caveat/latin-600.css';

export const NOTE_FONTS = [
  { id: 'sans', name: 'Современный', family: 'Nunito, "Segoe UI", sans-serif' },
  { id: 'serif', name: 'Классический', family: 'Lora, Georgia, serif' },
  { id: 'handwritten', name: 'Рукописный', family: 'Caveat, "Segoe Print", cursive' },
  { id: 'mono', name: 'Моноширинный', family: '"Courier New", monospace' },
];

export function noteFontStyle(font) {
  return { fontFamily: (NOTE_FONTS.find((item) => item.id === font) || NOTE_FONTS[0]).family };
}
