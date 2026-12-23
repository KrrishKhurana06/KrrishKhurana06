import {
  FONT_MONO,
  FONT_SANS,
  cardFrame,
  esc,
  pill,
  sectionHeader,
  svgDocument,
  wrapText
} from '../lib/svg.mjs';

const LANGUAGE_COLORS = {
  Python: '#3572A5',
  JavaScript: '#F7DF1E',
  TypeScript: '#3178C6',
  HTML: '#E34F26',
  CSS: '#663399',
  Markdown: '#8B949E'
};

export function renderProjects({ config, data, t, fontCss }) {
  const width = 840;
  const height = 295;

  const repos = (data.repositories || [])
    .filter((r) => r.name.toLowerCase() !== config.username.toLowerCase())
    .slice(0, 3);

  const fallbackConfigDesc = new Map(
    (config.projects || []).map((p) => [p.title.toLowerCase().replace(/[^a-z0-9]/g, ''), p.summary])
  );

  const cardW = 250;
  const cardH = 196;
  const gap = 17;
  const startX = 28;
  const startY = 76;

  const cards = repos
    .map((repo, idx) => {
      const x = startX + idx * (cardW + gap);
      const y = startY;
      const normalized = repo.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      const rawDesc =
        repo.description?.trim() ||
        fallbackConfigDesc.get(normalized) ||
        'Public repository on GitHub.';
      const cleanDesc = rawDesc.replaceAll('**', '');
      const descLines = wrapText(cleanDesc, 34, 4);
      const lang = repo.language || 'Code';
      const langColor = repo.languageColor && repo.languageColor !== '#8B949E'
        ? repo.languageColor
        : LANGUAGE_COLORS[lang] || t.accent;
      const updated = (repo.updatedAt || '').slice(0, 7);

      const langPill = pill({
        x: x + 14,
        y: y + 14,
        text: lang,
        fill: t.bg,
        stroke: t.border,
        textColor: t.text,
        height: 20,
        fontSize: 10
      });

      const descSvg = descLines
        .map(
          (line, lIdx) =>
            `<text x="${x + 14}" y="${y + 84 + lIdx * 17}" font-family="${FONT_SANS}" font-size="11.5" fill="${t.muted}">${esc(line)}</text>`
        )
        .join('');

      return `
      <g class="anim-fade" style="animation-delay: ${(0.1 + idx * 0.09).toFixed(2)}s">
        <rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="11" fill="${t.bgAlt}" stroke="${t.border}" stroke-width="1" />
        ${langPill.svg}
        <circle cx="${x + 14 + langPill.width + 10}" cy="${y + 24}" r="4" fill="${langColor}" />
        <text x="${x + 14}" y="${y + 58}" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="${t.text}">${esc(repo.name)}</text>
        ${descSvg}
        <line x1="${x + 14}" y1="${y + 160}" x2="${x + cardW - 14}" y2="${y + 160}" stroke="${t.border}" stroke-width="1" />
        <text x="${x + 14}" y="${y + 180}" font-family="${FONT_MONO}" font-size="11" fill="${t.accent}">★ ${esc(repo.stars ?? 0)}   ⑂ ${esc(repo.forks ?? 0)}</text>
        <text x="${x + cardW - 14}" y="${y + 180}" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" fill="${t.muted}">${esc(updated || 'ACTIVE')}</text>
      </g>`;
    })
    .join('');

  const body = `
  ${cardFrame({ width, height, t })}
  ${sectionHeader({
    kicker: '08 // FEATURED REPOSITORIES',
    title: 'Real Projects from GitHub',
    rightText: data.isSample ? 'SAMPLE DATA' : `LIVE REPOS • @${config.username}`,
    t
  })}
  ${cards}
  `;

  return svgDocument({
    id: 'projects-card',
    width,
    height,
    title: 'Featured GitHub Repositories',
    desc: `Featured repositories by ${config.username}: ${repos.map((r) => r.name).join(', ')}.`,
    fontCss,
    body,
    t
  });
}
