import {
  FONT_MONO,
  FONT_SANS,
  cardFrame,
  esc,
  pill,
  svgDocument
} from '../lib/svg.mjs';

// Compact 5x5 pixel-art bitmap font for uppercase A-Z and space
const PIXEL_FONT = {
  A: ['01110', '10001', '11111', '10001', '10001'],
  H: ['10001', '10001', '11111', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '11111'],
  K: ['10001', '10010', '11100', '10010', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001'],
  R: ['11110', '10001', '11110', '10010', '10001'],
  S: ['01111', '10000', '01110', '00001', '11110'],
  U: ['10001', '10001', '10001', '10001', '01110'],
  ' ': ['00000', '00000', '00000', '00000', '00000']
};

function renderPixelName(name, startX, startY, t) {
  const upper = String(name).toUpperCase();
  const cell = 6;
  const gap = 1;
  const step = cell + gap;
  const charGap = 10;
  let cursorX = startX;
  const rects = [];

  for (let cIdx = 0; cIdx < upper.length; cIdx += 1) {
    const ch = upper[cIdx];
    const glyph = PIXEL_FONT[ch] || PIXEL_FONT[' '];
    for (let row = 0; row < glyph.length; row += 1) {
      for (let col = 0; col < glyph[row].length; col += 1) {
        if (glyph[row][col] === '1') {
          const x = cursorX + col * step;
          const y = startY + row * step;
          const band = (cIdx + row + col) % 12;
          const fill = cIdx < 6 ? t.text : t.accent;
          rects.push(
            `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="1.2" fill="${fill}" class="px-name px-n-${band}" />`
          );
        }
      }
    }
    cursorX += ch === ' ' ? 16 : 5 * step + charGap;
  }

  return rects.join('');
}

function renderPortraitGrid(avatar, x0, y0, t) {
  const grid = 40;
  const cell = 4; // 40 * 4 = 160x160
  const pixels = avatar?.pixels;

  if (!pixels || pixels.length !== grid * grid) {
    // Deterministic fallback pixel pattern if no avatar was cached
    const fallback = [];
    for (let r = 0; r < grid; r += 1) {
      for (let c = 0; c < grid; c += 1) {
        const dist = Math.hypot(r - 19.5, c - 19.5);
        const fill = dist < 12 ? t.accent : dist < 16 ? t.accent2 : t.bgAlt;
        const wave = Math.floor((r + c) / 8) % 10;
        fallback.push(
          `<rect x="${x0 + c * cell}" y="${y0 + r * cell}" width="${cell}" height="${cell}" fill="${fill}" class="px-av px-a-${wave}" />`
        );
      }
    }
    return fallback.join('');
  }

  const rects = [];
  for (let r = 0; r < grid; r += 1) {
    const wave = Math.floor((r * 10) / grid);
    for (let c = 0; c < grid; c += 1) {
      const color = pixels[r * grid + c];
      rects.push(
        `<rect x="${x0 + c * cell}" y="${y0 + r * cell}" width="${cell}" height="${cell}" fill="${color}" class="px-av px-a-${wave}" />`
      );
    }
  }
  return rects.join('');
}

export function renderHeader({ config, data, t, fontCss }) {
  const width = 840;
  const height = 240;

  const waveStyles = Array.from({ length: 10 }, (_, i) =>
    `.px-a-${i} { animation-delay: ${(i * 0.045).toFixed(3)}s; }`
  ).join('\n    ');

  const nameStyles = Array.from({ length: 12 }, (_, i) =>
    `.px-n-${i} { animation-delay: ${(0.12 + i * 0.055).toFixed(3)}s; }`
  ).join('\n    ');

  const styles = `
    @keyframes pixelPop {
      0% { opacity: 0; transform: scale(0.35); }
      70% { opacity: 1; transform: scale(1.06); }
      100% { opacity: 1; transform: scale(1); }
    }
    .px-av {
      animation: pixelPop 0.35s ease-out both;
      transform-box: fill-box;
      transform-origin: center;
    }
    .px-name {
      animation: pixelPop 0.38s cubic-bezier(0.2, 0.8, 0.2, 1) both;
      transform-box: fill-box;
      transform-origin: center;
    }
    .cursor-blink {
      animation: pulseSoft 1.1s steps(2, start) infinite;
    }
    ${waveStyles}
    ${nameStyles}
  `;

  const statusPill = pill({
    x: 218,
    y: 174,
    text: config.profile.status,
    fill: t.bgAlt,
    stroke: t.accent,
    textColor: t.accent,
    height: 24,
    fontSize: 11
  });

  const locationPill = pill({
    x: 218 + statusPill.width + 10,
    y: 174,
    text: `@${config.username} • ${config.profile.location}`,
    fill: t.bgAlt,
    stroke: t.border,
    textColor: t.muted,
    height: 24,
    fontSize: 11
  });

  const defs = `
    <clipPath id="avatar-clip">
      <rect x="28" y="40" width="160" height="160" rx="12" />
    </clipPath>
  `;

  const body = `
  ${cardFrame({ width, height, t })}
  <rect x="26" y="38" width="164" height="164" rx="13" fill="${t.bgAlt}" stroke="${t.border}" stroke-width="1.5" />
  <g clip-path="url(#avatar-clip)">
    ${renderPortraitGrid(data.avatar, 28, 40, t)}
  </g>
  <text x="108" y="218" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" fill="${t.muted}">40x40 PIXEL PORTRAIT</text>

  <text x="218" y="48" font-family="${FONT_MONO}" font-size="11" font-weight="700" fill="${t.accent2}" letter-spacing="1.2">~/PROFILE/README.MD</text>
  <g>
    ${renderPixelName(config.profile.name, 218, 62, t)}
    <rect x="786" y="64" width="10" height="32" rx="2" fill="${t.accent2}" class="cursor-blink" />
  </g>

  <g class="anim-fade" style="animation-delay: 0.25s">
    <text x="218" y="124" font-family="${FONT_SANS}" font-size="15" font-weight="600" fill="${t.text}">${esc(config.profile.role)}</text>
    <text x="218" y="148" font-family="${FONT_SANS}" font-size="13" fill="${t.muted}">${esc(config.profile.tagline)}</text>
  </g>

  <g class="anim-fade" style="animation-delay: 0.4s">
    ${statusPill.svg}
    ${locationPill.svg}
  </g>
  `;

  return svgDocument({
    id: 'header-card',
    width,
    height,
    title: `${config.profile.name} — Profile Header`,
    desc: `40x40 pixel-art portrait of ${config.profile.name}, animated pixel name header, role (${config.profile.role}), and status (${config.profile.status}).`,
    fontCss,
    styles,
    defs,
    body,
    t
  });
}
