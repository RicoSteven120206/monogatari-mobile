import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const set = JSON.parse(readFileSync(require.resolve('@iconify-json/fluent-emoji/icons.json'), 'utf8'));

// nama di Monogatari → nama ikon di Fluent Emoji
const PICK = {
  again: 'face-with-spiral-eyes',          // Lupa
  hard: 'anxious-face-with-sweat',         // Sulit
  good: 'smiling-face-with-smiling-eyes',  // Bisa
  easy: 'smiling-face-with-sunglasses',    // Mudah
};

const size = set.width ?? 32;
let out = `// FILE INI DIBUAT OTOMATIS oleh scripts/generate-emoji.mjs — jangan diedit manual.\n`;
out += `// Sumber: Microsoft Fluent Emoji (MIT) melalui @iconify-json/fluent-emoji.\n\n`;
out += `export const FLUENT_EMOJI = {\n`;
for (const [key, name] of Object.entries(PICK)) {
  const icon = set.icons[name];
  if (!icon) throw new Error(`Emoji tidak ditemukan: ${name}`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">${icon.body}</svg>`;
  out += `  ${key}: ${JSON.stringify(svg)},\n`;
}
out += `} as const;\n\nexport type FluentEmojiName = keyof typeof FLUENT_EMOJI;\n`;
writeFileSync(new URL('../src/data/fluentEmoji.ts', import.meta.url), out);
console.log('src/data/fluentEmoji.ts dibuat:', Object.keys(PICK).join(', '));