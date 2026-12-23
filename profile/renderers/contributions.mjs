import {
  FONT_MONO,
  FONT_SANS,
  cardFrame,
  esc,
  sectionHeader,
  svgDocument
} from '../lib/svg.mjs';

function levelColor(level, t, isDark) {
  switch (level) {
    case 'FIRST_QUARTILE':
      return isDark ? '#3B2066' : '#DDD6FE';
    case 'SECOND_QUARTILE':
      return isDark ? '#5B21B6' : '#A78BFA';
    case 'THIRD_QUARTILE':
      return isDark ? '#7C3AED' : '#7C3AED';
    case 'FOURTH_QUARTILE':
      return t.accent2;
    default:
      return t.grid;
  }
}

export function renderContributions({ config, data, t, themeName, fontCss }) {
  const width = 840;
  const height = 250;
  const isDark = themeName === 'dark';
  const weeks = (data.contributions?.weeks || []).slice(-52);
  const total = data.contributions?.total ?? 0;
  const currentStreak = data.stats?.currentStreak ?? 0;
  const longestStreak = data.stats?.longestStreak ?? 0;
  const isFallback = Boolean(data.isSample || data.contributions?.graphqlFallback);

  const cell = 11;
  const gap = 4;
  const step = cell + gap;
  const gridX = 30;
  const gridY = 76;

  const colStyles = Array.from({ length: 13 }, (_, i) =>
    `.wk-col-${i} { animation-delay: ${(i * 0.035).toFixed(3)}s; }`
  ).join('\n    ');

  const styles = `
    @keyframes cellIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    .wk-cell {
      animation: cellIn 0.35s ease-out both;
    }
    .streak-ring {
      animation: pulseSoft 2.2s ease-in-out infinite;
    }
    ${colStyles}
  `;

  const cells = [];
  weeks.forEach((week, wIdx) => {
    const band = Math.floor((wIdx * 13) / Math.max(1, weeks.length));
    const days = week.contributionDays || [];
    days.forEach((day, dIdx) => {
      const x = gridX + wIdx * step;
      const y = gridY + dIdx * step;
      const fill = levelColor(day.contributionLevel, t, isDark);
      cells.push(
        `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5" fill="${fill}" class="wk-cell wk-col-${band}" />`
      );
    });
  });

  const statY = 190;
  const statCards = [
    { label: 'Total Contributions (1Y)', value: `${total}`, color: t.text },
    { label: 'Current Streak', value: `${currentStreak} days`, color: t.accent2, ring: true },
    { label: 'Longest Streak', value: `${longestStreak} days`, color: t.accent }
  ];

  const statsSvg = statCards
    .map((item, idx) => {
      const x = 28 + idx * 266;
      return `
      <g class="anim-fade" style="animation-delay: ${(0.25 + idx * 0.08).toFixed(2)}s">
        <rect x="${x}" y="${statY}" width="252" height="44" rx="9" fill="${t.bgAlt}" stroke="${t.border}" stroke-width="1" />
        ${item.ring ? `<circle cx="${x + 22}" cy="${statY + 22}" r="6" fill="none" stroke="${t.accent2}" stroke-width="2" class="streak-ring" />` : ''}
        <text x="${x + (item.ring ? 36 : 16)}" y="${statY + 20}" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="${item.color}">${esc(item.value)}</text>
        <text x="${x + (item.ring ? 36 : 16)}" y="${statY + 35}" font-family="${FONT_SANS}" font-size="11" fill="${t.muted}">${esc(item.label)}</text>
      </g>`;
    })
    .join('');

  const rightText = isFallback
    ? 'SAMPLE FALLBACK (NEEDS GITHUB_TOKEN)'
    : `52 WEEKS • @${config.username}`;

  const body = `
  ${cardFrame({ width, height, t })}
  ${sectionHeader({
    kicker: '07 // CONTRIBUTION CALENDAR',
    title: 'Contributions & Streak Activity',
    rightText,
    t
  })}
  <g>${cells.join('')}</g>
  ${statsSvg}
  `;

  return svgDocument({
    id: 'contributions-card',
    width,
    height,
    title: 'Contribution Calendar and Streak',
    desc: `${total} contributions in the past year, current streak ${currentStreak} days, longest streak ${longestStreak} days.`,
    fontCss,
    styles,
    body,
    t
  });
}
