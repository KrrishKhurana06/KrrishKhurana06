import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { XMLValidator } from 'fast-xml-parser';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CARDS_DIR = path.join(__dirname, 'cards');

const EXPECTED_CARDS = [
  '01-header',
  '02-about',
  '03-activity',
  '04-stack',
  '05-stats',
  '06-languages',
  '07-contributions',
  '08-projects',
  '08-proj-1',
  '08-proj-2',
  '08-proj-3',
  '09-footer',
  '09-btn-github',
  '09-btn-linkedin',
  '09-btn-email'
];

const THEMES = ['light', 'dark'];

function isPinkishHex(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  // Pink/magenta/rose: high red, significant blue, suppressed green, red >= blue * 0.9
  return r >= 170 && b >= 110 && g <= Math.min(r, b) * 0.68 && r >= b * 0.85;
}

async function validateFile(filePath, cardId) {
  const xml = await fs.readFile(filePath, 'utf8');
  const bytes = Buffer.byteLength(xml, 'utf8');
  const result = XMLValidator.validate(xml);
  const errors = [];

  if (result !== true) {
    errors.push(`Invalid XML: ${result.err?.msg || 'unknown error'}`);
  }
  if (!xml.includes('xmlns="http://www.w3.org/2000/svg"')) {
    errors.push('Missing SVG namespace');
  }
  if (!xml.includes('viewBox="')) {
    errors.push('Missing viewBox');
  }
  if (!xml.includes('role="img"') || !xml.includes('aria-labelledby="')) {
    errors.push('Missing accessibility attributes (role="img" / aria-labelledby)');
  }
  if (!xml.includes('<title ') || !xml.includes('<desc ')) {
    errors.push('Missing <title> or <desc>');
  }
  if (!xml.includes('prefers-reduced-motion: reduce')) {
    errors.push('Missing prefers-reduced-motion media query');
  }
  if (/<script[\s>]/i.test(xml) || /<foreignObject[\s>]/i.test(xml)) {
    errors.push('Contains disallowed <script> or <foreignObject> tag');
  }
  if (/\son(?:load|click|error|mouseover)=/i.test(xml)) {
    errors.push('Contains disallowed inline event handler');
  }

  const xmlWithoutNs = xml.replaceAll('http://www.w3.org/2000/svg', '');
  if (/https?:\/\//i.test(xmlWithoutNs)) {
    errors.push('Contains external http(s) URL inside SVG');
  }

  // Strip base64 data URIs before scanning for hex colors
  const xmlNoBase64 = xml.replace(/data:[^;]+;base64,[A-Za-z0-9+/=]+/g, '');
  for (const match of xmlNoBase64.matchAll(/#[0-9a-fA-F]{6}\b/g)) {
    if (isPinkishHex(match[0])) {
      errors.push(`Contains disallowed pink-like color: ${match[0]}`);
    }
  }

  if (cardId.startsWith('09-btn-') && bytes > 5120) {
    errors.push(`Button SVG exceeds 5 KB budget (${bytes} bytes)`);
  } else if (bytes > 160000) {
    errors.push(`SVG exceeds 160 KB budget (${bytes} bytes)`);
  }

  if (cardId === '01-header') {
    if (!/<image\s+href="data:image\/(png|jpeg);base64,/i.test(xml)) {
      errors.push('Missing embedded base64 profile photograph (<image href="data:image/...">)');
    }
  }

  return { errors, bytes };
}

async function main() {
  const expectedFiles = EXPECTED_CARDS.flatMap((id) =>
    THEMES.map((theme) => ({ id, name: `${id}-${theme}.svg` }))
  );

  let failures = 0;
  let totalBytes = 0;
  for (const item of expectedFiles) {
    const filePath = path.join(CARDS_DIR, item.name);
    try {
      await fs.access(filePath);
    } catch {
      console.error(`FAIL ${item.name}: file missing`);
      failures += 1;
      continue;
    }

    const { errors, bytes } = await validateFile(filePath, item.id);
    totalBytes += bytes;
    if (errors.length > 0) {
      console.error(`FAIL ${item.name}:\n  - ${errors.join('\n  - ')}`);
      failures += 1;
    } else {
      console.log(`PASS ${item.name} (${(bytes / 1024).toFixed(1)} KB)`);
    }
  }

  if (failures > 0) {
    console.error(`\nValidation failed for ${failures} SVG file(s).`);
    process.exit(1);
  }

  console.log(`\nAll ${expectedFiles.length} SVG files passed validation (total ${(totalBytes / 1024).toFixed(1)} KB).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
