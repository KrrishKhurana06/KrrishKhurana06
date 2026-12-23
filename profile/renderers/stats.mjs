import {
  FONT_MONO,
  FONT_SANS,
  cardFrame,
  esc,
  sectionHeader,
  svgDocument
} from '../lib/svg.mjs';

export function renderStats({ config, data, t, fontCss }) {
  const width = 840;
  const height = 215;
  const s = data.stats || {};
  const p = data.profile || {};
  const isFallback = Boolean(data.isSample || s.graphqlFallback);

  const metrics = [
    { label: 'Total Stars', value: s.totalStars ?? 0, color: t.accent, live: true },
    { label: 'Total Commits', value: s.totalCommits ?? 0, color: t.accent2, live: !isFallback },
    { label: 'Pull Requests', value: s.pullRequests ?? 0, color: t.accent, live: !isFallback },
    { label: 'Issues', value: s.issues ?? 0, color: t.accent2, live: !isFallback },
    { label: 'Public Repos', value: p.publicRepos ?? 0, color: t.text, live: true },
    { label: 'Contributed To', value: s.contributedTo ?? 0, color: t.text, live: !isFallback },
    { label: 'Total Forks', value: s.totalForks ?? 0, color: t.muted, live: true },
    { label: 'Followers', value: p.followers ?? 0, color: t.muted, live: true }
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

      return `
      <g class="anim-fade" style="animation-delay: ${(0.06 + idx * 0.05).toFixed(2)}s">
        <rect x="${x}" y="${y}" width="${boxW}" height="${boxH}" rx="9" fill="${t.bgAlt}" stroke="${t.border}" stroke-width="1" />
        <text x="${x + 14}" y="${y + 26}" font-family="${FONT_MONO}" font-size="20" font-weight="700" fill="${m.color}">${esc(m.value)}</text>
        <text x="${x + 14}" y="${y + 44}" font-family="${FONT_SANS}" font-size="11.5" fill="${t.muted}">${esc(m.label)}${!m.live ? ' *' : ''}</text>
      </g>`;
    })
    .join('');

  const rightText = isFallback
    ? '* SAMPLE FALLBACK (NEEDS GITHUB_TOKEN)'
    : `GITHUB GRAPHQL • @${config.username}`;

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
    desc: `GitHub statistics for ${config.username}: ${s.totalStars ?? 0} stars, ${s.totalCommits ?? 0} commits, ${s.pullRequests ?? 0} pull requests, ${p.publicRepos ?? 0} public repositories.`,
    fontCss,
    body,
    t
  });
}
