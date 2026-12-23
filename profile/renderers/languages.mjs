import {
  FONT_MONO,
  FONT_SANS,
  cardFrame,
  esc,
  sectionHeader,
  svgDocument
} from '../lib/svg.mjs';

export function renderLanguages({ config, data, t, fontCss }) {
  const width = 840;
  const height = 225;
  const langs = (data.languages || []).slice(0, 6);

  const styles = `
    @keyframes barGrow {
      from { transform: scaleX(0); }
      to { transform: scaleX(1); }
    }
    .bar-grow {
      transform-origin: left center;
      transform-box: fill-box;
      animation: barGrow 0.75s cubic-bezier(0.2, 0.8, 0.2, 1) both;
    }
  `;

  const barX = 28;
  const barY = 78;
  const barW = 784;
  const barH = 14;

  let curX = barX;
  const totalPct = langs.reduce((s, l) => s + (l.percent || 0), 0) || 100;
  const segments = langs.map((lang, idx) => {
    const segW = idx === langs.length - 1
      ? Math.max(2, barX + barW - curX)
      : Math.max(4, Math.round((lang.percent / totalPct) * barW));
    const rect = `<rect x="${curX}" y="${barY}" width="${segW}" height="${barH}" fill="${lang.color || t.accent}" />`;
    curX += segW;
    return rect;
  });

  const defs = `
    <clipPath id="lang-bar-clip">
      <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="7" />
    </clipPath>
  `;

  const cols = 2;
  const colW = 382;
  const rowH = 32;
  const listStartY = 112;

  const rows = langs.length
    ? langs
        .map((lang, idx) => {
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const x = 28 + col * (colW + 20);
          const y = listStartY + row * rowH;
          const meterW = Math.max(6, Math.round((lang.percent / 100) * 140));

          return `
      <g class="anim-fade" style="animation-delay: ${(0.12 + idx * 0.07).toFixed(2)}s">
        <circle cx="${x + 6}" cy="${y + 10}" r="5" fill="${lang.color || t.accent}" />
        <text x="${x + 20}" y="${y + 14}" font-family="${FONT_SANS}" font-size="13" font-weight="600" fill="${t.text}">${esc(lang.name)}</text>
        <rect x="${x + 175}" y="${y + 6}" width="140" height="7" rx="3.5" fill="${t.bgAlt}" stroke="${t.border}" stroke-width="0.5" />
        <rect x="${x + 175}" y="${y + 6}" width="${meterW}" height="7" rx="3.5" fill="${lang.color || t.accent}" class="bar-grow" style="animation-delay: ${(0.2 + idx * 0.07).toFixed(2)}s" />
        <text x="${x + colW}" y="${y + 14}" text-anchor="end" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="${t.muted}">${esc(lang.percent.toFixed(1))}%</text>
      </g>`;
        })
        .join('')
    : `<text x="28" y="136" font-family="${FONT_MONO}" font-size="13" fill="${t.muted}">Language byte breakdown unavailable.</text>`;

  const rightText = data.isSample
    ? 'SAMPLE MODE (LOCAL TEST)'
    : `BYTE-WEIGHTED • @${config.username}`;

  const body = `
  ${cardFrame({ width, height, t })}
  ${sectionHeader({
    kicker: '06 // PROGRAMMING LANGUAGES',
    title: 'Language Distribution',
    rightText,
    t
  })}
  ${langs.length ? `<g clip-path="url(#lang-bar-clip)" class="bar-grow">${segments.join('')}</g>` : ''}
  ${rows}
  `;

  return svgDocument({
    id: 'languages-card',
    width,
    height,
    title: 'Programming Language Distribution',
    desc: `Programming languages used by ${config.username}: ${langs.map((l) => `${l.name} ${l.percent}%`).join(', ') || 'unavailable'}.`,
    fontCss,
    styles,
    defs,
    body,
    t
  });
}
