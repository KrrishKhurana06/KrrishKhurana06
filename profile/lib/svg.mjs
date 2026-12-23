import * as simpleIcons from 'simple-icons';

export const FONT_MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
export const FONT_SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

export function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function truncate(str, maxLen) {
  const s = String(str ?? '').trim();
  if (s.length <= maxLen) return s;
  return `${s.slice(0, Math.max(0, maxLen - 3)).trimEnd()}...`;
}

export function wrapText(str, maxChars, maxLines = 3) {
  const words = String(str ?? '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[maxLines - 1] = truncate(lines[maxLines - 1], maxChars);
  }
  return lines;
}

const SLUG_TO_EXPORT = {
  python: 'siPython',
  javascript: 'siJavascript',
  typescript: 'siTypescript',
  html5: 'siHtml5',
  css: 'siCss',
  react: 'siReact',
  vite: 'siVite',
  tailwindcss: 'siTailwindcss',
  fastapi: 'siFastapi',
  postgresql: 'siPostgresql',
  sqlite: 'siSqlite',
  git: 'siGit',
  github: 'siGithub',
  docker: 'siDocker',
  linux: 'siLinux',
  postman: 'siPostman',
  huggingface: 'siHuggingface',
  langchain: 'siLangchain',
  nvidia: 'siNvidia',
  sqlalchemy: 'siSqlalchemy',
  linkedin: 'siLinkedin',
  gmail: 'siGmail'
};

export function getSimpleIcon(slug) {
  const key = SLUG_TO_EXPORT[String(slug).toLowerCase()];
  if (key && simpleIcons[key]) {
    return simpleIcons[key];
  }
  const normalized = `si${String(slug).charAt(0).toUpperCase()}${String(slug).slice(1).toLowerCase()}`;
  return simpleIcons[normalized] || null;
}

export function cardFrame({ width, height, t, radius = 14 }) {
  return `
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${radius}" fill="${t.bg}" stroke="${t.border}" stroke-width="1" />
  <rect x="1" y="1" width="${width - 2}" height="4" rx="2" fill="url(#accent-grad)" opacity="0.9" />`;
}

export function sectionHeader({ x = 28, y = 34, kicker, title, rightText = '', t }) {
  return `
  <text x="${x}" y="${y}" font-family="${FONT_MONO}" font-size="11" font-weight="700" fill="${t.accent}" letter-spacing="1.4">${esc(kicker.toUpperCase())}</text>
  <text x="${x}" y="${y + 22}" font-family="${FONT_SANS}" font-size="18" font-weight="700" fill="${t.text}">${esc(title)}</text>
  ${rightText ? `<text x="812" y="${y + 18}" text-anchor="end" font-family="${FONT_MONO}" font-size="11" fill="${t.muted}">${esc(rightText)}</text>` : ''}`;
}

export function pill({ x, y, text, fill, stroke, textColor, height = 22, fontSize = 11 }) {
  const label = String(text);
  const w = Math.max(48, Math.round(label.length * (fontSize * 0.62) + 18));
  return {
    width: w,
    svg: `<g transform="translate(${x}, ${y})">
      <rect width="${w}" height="${height}" rx="${height / 2}" fill="${fill}" stroke="${stroke}" stroke-width="1" />
      <text x="${w / 2}" y="${height / 2 + 4}" text-anchor="middle" font-family="${FONT_MONO}" font-size="${fontSize}" font-weight="700" fill="${textColor}">${esc(label)}</text>
    </g>`
  };
}

export function svgDocument({ id, width, height, title, desc, fontCss = '', styles = '', defs = '', body, t }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${id}-title ${id}-desc">
  <title id="${id}-title">${esc(title)}</title>
  <desc id="${id}-desc">${esc(desc)}</desc>
  <defs>
    <linearGradient id="accent-grad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.accent}" />
      <stop offset="55%" stop-color="${t.accent2}" />
      <stop offset="100%" stop-color="${t.cyan || t.accent2}" />
    </linearGradient>
    ${defs}
  </defs>
  <style>
    ${fontCss}
    @keyframes fadeUp {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes pulseSoft {
      0%, 100% { opacity: 0.45; }
      50% { opacity: 1; }
    }
    .anim-fade { animation: fadeUp 0.55s ease-out both; }
    ${styles}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
        opacity: 1 !important;
        transform: none !important;
      }
    }
  </style>
  ${body}
</svg>
`;
}
