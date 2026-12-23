import {
  FONT_MONO,
  FONT_SANS,
  cardFrame,
  esc,
  getSimpleIcon,
  svgDocument
} from '../lib/svg.mjs';

export function renderFooter({ config, t, themeName, fontCss }) {
  const width = 840;
  const height = 148;
  const isDark = themeName === 'dark';

  const cols = 48;
  const rows = 2;
  const cell = 11;
  const gap = 5;
  const startX = 36;
  const startY = 24;

  const palette = [
    t.grid,
    isDark ? '#3B2066' : '#DDD6FE',
    isDark ? '#5B21B6' : '#A78BFA',
    t.accent,
    t.accent2
  ];

  const styles = `
    @keyframes sqWave {
      0%, 100% { opacity: 0.35; }
      50% { opacity: 1; }
    }
    .sq-wave {
      animation: sqWave 3.2s ease-in-out infinite;
    }
  `;

  const squares = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const idx = (c * 3 + r * 7) % palette.length;
      const delay = ((c % 12) * 0.16 + r * 0.25).toFixed(2);
      squares.push(
        `<rect x="${startX + c * (cell + gap)}" y="${startY + r * (cell + gap)}" width="${cell}" height="${cell}" rx="2.5" fill="${palette[idx]}" class="sq-wave" style="animation-delay: ${delay}s" />`
      );
    }
  }

  const links = (config.profile.links || []).slice(0, 3);
  const linkItems = links
    .map((link, idx) => {
      const x = 28 + idx * 140;
      const y = 96;
      const icon = getSimpleIcon(link.icon);
      return `
      <g transform="translate(${x}, ${y})">
        <rect width="128" height="30" rx="7" fill="${t.bgAlt}" stroke="${t.border}" stroke-width="1" />
        ${icon ? `<svg x="10" y="7" width="16" height="16" viewBox="0 0 24 24"><path d="${icon.path}" fill="${t.accent}" /></svg>` : ''}
        <text x="34" y="19" font-family="${FONT_MONO}" font-size="11.5" font-weight="700" fill="${t.text}">${esc(link.label)}</text>
      </g>`;
    })
    .join('');

  const body = `
  ${cardFrame({ width, height, t })}
  <g>${squares.join('')}</g>
  <text x="28" y="80" font-family="${FONT_SANS}" font-size="14" font-weight="700" fill="${t.text}">${esc(config.profile.name)} — ${esc(config.profile.status)}</text>
  <text x="812" y="80" text-anchor="end" font-family="${FONT_MONO}" font-size="11" fill="${t.muted}">Auto-refreshed daily via GitHub Actions</text>
  ${linkItems}
  <text x="812" y="116" text-anchor="end" font-family="${FONT_MONO}" font-size="11" fill="${t.accent2}">khuranakrrish086@gmail.com</text>
  `;

  return svgDocument({
    id: 'footer-card',
    width,
    height,
    title: 'Profile Footer',
    desc: `Footer with animated contribution squares, contact links (${links.map((l) => l.label).join(', ')}), and daily refresh note.`,
    fontCss,
    styles,
    body,
    t
  });
}
