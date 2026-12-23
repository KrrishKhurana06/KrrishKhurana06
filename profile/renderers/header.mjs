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

export function renderHeader({ config, data, t, fontCss }) {
  const width = 840;
  const height = 240;

  const nameStyles = Array.from({ length: 12 }, (_, i) =>
    `.px-n-${i} { animation-delay: ${(0.12 + i * 0.055).toFixed(3)}s; }`
  ).join('\n    ');

  const styles = `
    @keyframes pixelPop {
      0% { opacity: 0; transform: scale(0.35); }
      70% { opacity: 1; transform: scale(1.06); }
      100% { opacity: 1; transform: scale(1); }
    }
    .px-name {
      animation: pixelPop 0.38s cubic-bezier(0.2, 0.8, 0.2, 1) both;
      transform-box: fill-box;
      transform-origin: center;
    }
    .cursor-blink {
      animation: pulseSoft 1.1s steps(2, start) infinite;
    }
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
      <rect x="28" y="40" width="160" height="160" rx="18" />
    </clipPath>
  `;

  const avatarDataUri = data.avatar?.dataUri || '';
  const portraitSvg = avatarDataUri
    ? `<image href="${avatarDataUri}" x="28" y="40" width="160" height="160" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatar-clip)" />`
    : `<rect x="28" y="40" width="160" height="160" rx="18" fill="${t.bgAlt}" />
       <text x="108" y="126" text-anchor="middle" font-family="${FONT_MONO}" font-size="28" font-weight="700" fill="${t.accent}">KK</text>`;

  const body = `
  ${cardFrame({ width, height, t })}
  <g class="anim-fade">
    <rect x="26" y="38" width="164" height="164" rx="20" fill="${t.bgAlt}" stroke="url(#accent-grad)" stroke-width="2" />
    ${portraitSvg}
  </g>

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
    desc: `Profile photograph of ${config.profile.name}, animated pixel name header, role (${config.profile.role}), and status (${config.profile.status}).`,
    fontCss,
    styles,
    defs,
    body,
    t
  });
}
