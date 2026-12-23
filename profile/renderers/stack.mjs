import {
  FONT_MONO,
  cardFrame,
  esc,
  getSimpleIcon,
  pill,
  sectionHeader,
  svgDocument
} from '../lib/svg.mjs';

export function renderStack({ config, t, fontCss }) {
  const width = 840;
  const height = 314;
  const groups = config.techGroups.slice(0, 6);

  const cols = 3;
  const boxW = 250;
  const boxH = 74;
  const gapX = 17;
  const gapY = 12;
  const startX = 28;
  const startY = 74;

  const groupCards = groups
    .map((group, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = startX + col * (boxW + gapX);
      const y = startY + row * (boxH + gapY);

      const icons = group.items.slice(0, 5).map((slug, iIdx) => {
        const icon = getSimpleIcon(slug);
        const ix = x + 14 + iIdx * 42;
        const iy = y + 36;
        if (!icon) {
          return `<rect x="${ix}" y="${iy}" width="24" height="24" rx="5" fill="${t.bg}" stroke="${t.border}" />
            <text x="${ix + 12}" y="${iy + 16}" text-anchor="middle" font-family="${FONT_MONO}" font-size="9" fill="${t.muted}">${esc(slug.slice(0, 2).toUpperCase())}</text>`;
        }
        return `<g transform="translate(${ix}, ${iy})">
          <rect x="-4" y="-4" width="28" height="28" rx="6" fill="${t.bg}" stroke="${t.border}" stroke-width="1" />
          <svg width="20" height="20" viewBox="0 0 24 24">
            <path d="${icon.path}" fill="${t.text}" />
          </svg>
        </g>`;
      });

      return `
      <g class="anim-fade" style="animation-delay: ${(0.08 + idx * 0.06).toFixed(2)}s">
        <rect x="${x}" y="${y}" width="${boxW}" height="${boxH}" rx="10" fill="${t.bgAlt}" stroke="${t.border}" stroke-width="1" />
        <text x="${x + 12}" y="${y + 20}" font-family="${FONT_MONO}" font-size="11" font-weight="700" fill="${idx % 2 === 0 ? t.accent : t.accent2}">${esc(group.label.toUpperCase())}</text>
        ${icons.join('')}
      </g>`;
    })
    .join('');

  // Render AI/ML focus keywords as wrapped pill chips so they never overflow
  const chipStartX = 122;
  const chipMaxX = 798;
  let chipX = chipStartX;
  let chipY = 250;
  const chipSvgs = [];

  for (const topic of config.aiFocus) {
    const estW = Math.max(48, Math.round(topic.length * (10 * 0.62) + 18));
    if (chipX + estW > chipMaxX) {
      chipX = 40;
      chipY += 24;
    }
    const chip = pill({
      x: chipX,
      y: chipY,
      text: topic,
      fill: t.bg,
      stroke: t.border,
      textColor: t.muted,
      height: 19,
      fontSize: 10
    });
    chipSvgs.push(chip.svg);
    chipX += chip.width + 6;
  }

  const body = `
  ${cardFrame({ width, height, t })}
  ${sectionHeader({
    kicker: '04 // TECH STACK',
    title: 'Languages, Frameworks & AI Tooling',
    rightText: 'EMBEDDED VECTOR ICONS',
    t
  })}
  ${groupCards}
  <g class="anim-fade" style="animation-delay: 0.45s">
    <rect x="28" y="242" width="784" height="58" rx="8" fill="${t.bgAlt}" stroke="${t.border}" stroke-width="1" />
    <text x="40" y="263" font-family="${FONT_MONO}" font-size="10.5" font-weight="700" fill="${t.accent}">AI/ML FOCUS:</text>
    ${chipSvgs.join('')}
  </g>
  `;

  return svgDocument({
    id: 'stack-card',
    width,
    height,
    title: 'Tech Stack & AI Tooling',
    desc: `Technology stack organized across ${groups.map((g) => g.label).join(', ')} and AI/ML focus areas.`,
    fontCss,
    body,
    t
  });
}
