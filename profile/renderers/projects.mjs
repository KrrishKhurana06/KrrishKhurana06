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
  CSS: '#2878F0',
  Markdown: '#8B949E'
};

export function getFeaturedRepos(data, config) {
  return (data.repositories || [])
    .filter((r) => r.name.toLowerCase() !== config.username.toLowerCase())
    .slice(0, 3);
}

export function renderProjectsHeader({ config, data, t, fontCss }) {
  const width = 840;
  const height = 74;

  const body = `
  ${cardFrame({ width, height, t })}
  ${sectionHeader({
    kicker: '08 // FEATURED REPOSITORIES',
    title: 'Real Projects from GitHub',
    rightText: data.isSample ? 'SAMPLE MODE (LOCAL TEST)' : `LIVE REPOS • @${config.username}`,
    t
  })}
  `;

  return svgDocument({
    id: 'projects-header',
    width,
    height,
    title: 'Featured GitHub Repositories',
    desc: `Featured repositories header for ${config.username}.`,
    fontCss,
    body,
    t
  });
}

export function renderProjectCard({ repo, idx, config, t, fontCss }) {
  const width = 268;
  const height = 196;

  const fallbackConfigDesc = new Map(
    (config.projects || []).map((p) => [p.title.toLowerCase().replace(/[^a-z0-9]/g, ''), p.summary])
  );

  const normalized = repo.name.toLowerCase().replace(/[^a-z0-9]/g, '');
  const rawDesc =
    repo.description?.trim() ||
    fallbackConfigDesc.get(normalized) ||
    'Public repository on GitHub.';
  const cleanDesc = rawDesc.replaceAll('**', '');
  const descLines = wrapText(cleanDesc, 36, 4);
  const lang = repo.language || 'Code';
  const langColor = repo.languageColor && repo.languageColor !== '#8B949E'
    ? repo.languageColor
    : LANGUAGE_COLORS[lang] || t.accent;
  const updated = (repo.updatedAt || '').slice(0, 7);

  const langPill = pill({
    x: 16,
    y: 16,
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
        `<text x="16" y="${84 + lIdx * 17}" font-family="${FONT_SANS}" font-size="11.5" fill="${t.secondary || t.muted}">${esc(line)}</text>`
    )
    .join('');

  const body = `
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="${t.card || t.bgAlt}" stroke="${t.border}" stroke-width="1" />
  <rect x="1" y="1" width="${width - 2}" height="3" rx="1.5" fill="url(#accent-grad)" opacity="0.85" />
  <g class="anim-fade" style="animation-delay: ${(0.08 + idx * 0.08).toFixed(2)}s">
    ${langPill.svg}
    <circle cx="${16 + langPill.width + 10}" cy="26" r="4" fill="${langColor}" />
    <text x="16" y="58" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="${t.text}">${esc(repo.name)}</text>
    ${descSvg}
    <line x1="16" y1="160" x2="${width - 16}" y2="160" stroke="${t.border}" stroke-width="1" />
    <text x="16" y="180" font-family="${FONT_MONO}" font-size="11" fill="${t.accent}">★ ${esc(repo.stars ?? 0)}   ⑂ ${esc(repo.forks ?? 0)}</text>
    <text x="${width - 16}" y="180" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" fill="${t.muted}">${esc(updated || 'ACTIVE')}</text>
  </g>
  `;

  return svgDocument({
    id: `project-card-${idx + 1}`,
    width,
    height,
    title: repo.name,
    desc: `${repo.name} (${lang}) — ${cleanDesc}`,
    fontCss,
    body,
    t
  });
}
