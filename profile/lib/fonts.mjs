import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FONTS_DIR = path.resolve(__dirname, '../fonts');

const CHARSET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789' +
  ' !@#$%^&*()-_=+[]{};:\'",.<>/?\\|`~•·–—…→←↑↓★☆●○◆◇■□▪▫';

let cachedCss = null;

export async function getEmbeddedFontCss() {
  if (cachedCss !== null) return cachedCss;

  try {
    const [regBuf, boldBuf] = await Promise.all([
      fs.readFile(path.join(FONTS_DIR, 'JetBrainsMono-Regular.ttf')),
      fs.readFile(path.join(FONTS_DIR, 'JetBrainsMono-Bold.ttf'))
    ]);

    const [regWoff2, boldWoff2] = await Promise.all([
      subsetFont(regBuf, CHARSET, { targetFormat: 'woff2' }),
      subsetFont(boldBuf, CHARSET, { targetFormat: 'woff2' })
    ]);

    cachedCss = `
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 400;
  src: url('data:font/woff2;base64,${Buffer.from(regWoff2).toString('base64')}') format('woff2');
}
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 700;
  src: url('data:font/woff2;base64,${Buffer.from(boldWoff2).toString('base64')}') format('woff2');
}`;
  } catch (err) {
    console.warn(`Warning: font subsetting failed (${err.message}); using system monospace fallback.`);
    cachedCss = '';
  }

  return cachedCss;
}
