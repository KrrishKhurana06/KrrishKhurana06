import {
  FONT_MONO,
  FONT_SANS,
  cardFrame,
  esc,
  sectionHeader,
  svgDocument,
  wrapText
} from '../lib/svg.mjs';

export function renderAbout({ config, t, fontCss }) {
  const width = 840;
  const height = 250;

  const bioLines = [
    ...wrapText(config.about.body[0], 66, 2),
    ...wrapText(config.about.body[1], 66, 2),
    ...wrapText(config.about.body[2], 66, 2)
  ].slice(0, 6);

  const bioSvg = bioLines
    .map(
      (line, idx) =>
        `<text x="28" y="${98 + idx * 21}" font-family="${FONT_SANS}" font-size="13" fill="${idx >= 4 ? t.text : t.muted}">${esc(line)}</text>`
    )
    .join('\n  ');

  const highlights = config.about.highlights.slice(0, 3);
  const highlightSvg = highlights
    .map((item, idx) => {
      const y = 78 + idx * 52;
      return `
      <g class="anim-fade" style="animation-delay: ${(0.15 + idx * 0.1).toFixed(2)}s">
        <rect x="572" y="${y}" width="240" height="44" rx="8" fill="${t.bgAlt}" stroke="${t.border}" stroke-width="1" />
        <text x="586" y="${y + 27}" font-family="${FONT_MONO}" font-size="15" font-weight="700" fill="${idx === 0 ? t.accent : idx === 1 ? t.accent2 : t.text}">${esc(item.value)}</text>
        <text x="676" y="${y + 26}" font-family="${FONT_SANS}" font-size="11.5" fill="${t.muted}">${esc(item.label)}</text>
      </g>`;
    })
    .join('');

  const body = `
  ${cardFrame({ width, height, t })}
  ${sectionHeader({
    kicker: '02 // ABOUT & LEADERSHIP',
    title: 'B.Tech CSE (AI & ML) • SRMIST (2024–2028)',
    rightText: 'SRMIST • CSI LEAD',
    t
  })}
  <g class="anim-fade" style="animation-delay: 0.1s">
    ${bioSvg}
  </g>
  ${highlightSvg}
  `;

  return svgDocument({
    id: 'about-card',
    width,
    height,
    title: 'About & Leadership',
    desc: `${config.about.headline}. ${config.about.body.join(' ')}`,
    fontCss,
    body,
    t
  });
}
