import {
  FONT_MONO,
  FONT_SANS,
  cardFrame,
  esc,
  sectionHeader,
  svgDocument
} from '../lib/svg.mjs';

function fmtVal(val) {
  return val === null || val === undefined ? 'N/A' : String(val);
}

export function renderStats({ config, data, t, fontCss }) {
  const width = 840;
  const height = 215;
  const s = data.stats || {};
  const p = data.profile || {};

  const metrics = [
    { label: 'Total Stars', value: fmtVal(s.totalStars), color: t.accent },
    { label: 'Total Commits', value: fmtVal(s.totalCommits), color: t.accent2 },
    { label: 'Pull Requests', value: fmtVal(s.pullRequests), color: t.accent },
    { label: 'Issues', value: fmtVal(s.issues), color: t.accent2 },
    { label: 'Public Repos', value: fmtVal(p.publicRepos), color: t.text },
    { label: 'Contributed To', value: fmtVal(s.contributedTo), color: t.text },
    { label: 'Total Forks', value: fmtVal(s.totalForks), color: t.muted },
    { label: 'Followers', value: fmtVal(p.followers), color: t.muted }
  ];

  const cols = 4;
  const boxW = 184;
  const boxH = 56;
  const gapX = 16;
  const gapY = 12;
  const startX = 28;
  const startY = 76;

  const tiles = metrics
    .map((m, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = startX + col * (boxW + gapX);
      const y = startY + row * (boxH + gapY);
      const isNA = m.value === 'N/A';

      return `
      <g class="anim-fade" style="animation-delay: ${(0.06 + idx * 0.05).toFixed(2)}s">
        <rect x="${x}" y="${y}" width="${boxW}" height="${boxH}" rx="9" fill="${t.bgAlt}" stroke="${t.border}" stroke-width="1" />
        <text x="${x + 14}" y="${y + 26}" font-family="${FONT_MONO}" font-size="20" font-weight="700" fill="${isNA ? t.muted : m.color}">${esc(m.value)}</text>
        <text x="${x + 14}" y="${y + 44}" font-family="${FONT_SANS}" font-size="11.5" fill="${t.muted}">${esc(m.label)}</text>
      </g>`;
    })
    .join('');

  const rightText = data.isSample
    ? 'SAMPLE MODE (LOCAL TEST)'
    : data.graphqlAvailable
      ? `GITHUB GRAPHQL • @${config.username}`
      : `LIVE REST API • @${config.username}`;

  const body = `
  ${cardFrame({ width, height, t })}
  ${sectionHeader({
    kicker: '05 // GITHUB STATISTICS',
    title: 'Account & Contribution Metrics',
    rightText,
    t
  })}
  ${tiles}
  `;

  return svgDocument({
    id: 'stats-card',
    width,
    height,
    title: 'GitHub Statistics',
    desc: `GitHub statistics for ${config.username}: ${fmtVal(s.totalStars)} stars, ${fmtVal(s.totalCommits)} commits, ${fmtVal(s.pullRequests)} pull requests, ${fmtVal(p.publicRepos)} public repositories.`,
    fontCss,
    body,
    t
  });
}
