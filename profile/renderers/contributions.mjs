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
  const hasCalendar = weeks.length > 0;
  const total = data.contributions?.total;
  const currentStreak = data.stats?.currentStreak;
  const longestStreak = data.stats?.longestStreak;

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

  let calendarSvg = '';
  if (hasCalendar) {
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
    calendarSvg = `<g>${cells.join('')}</g>`;
  } else {
    calendarSvg = `
    <g>
      <rect x="28" y="76" width="784" height="100" rx="10" fill="${t.bgAlt}" stroke="${t.border}" stroke-width="1" stroke-dasharray="4 4" />
      <text x="420" y="122" text-anchor="middle" font-family="${FONT_MONO}" font-size="12.5" font-weight="700" fill="${t.text}">Contribution calendar unavailable without GITHUB_TOKEN</text>
      <text x="420" y="143" text-anchor="middle" font-family="${FONT_SANS}" font-size="12" fill="${t.muted}">Live GraphQL calendar &amp; streaks are populated automatically in GitHub Actions.</text>
    </g>`;
  }

  const statY = 190;
  const statCards = [
    {
      label: 'Total Contributions (1Y)',
      value: total === null || total === undefined ? 'N/A' : `${total}`,
      color: t.text
    },
    {
      label: 'Current Streak',
      value: currentStreak === null || currentStreak === undefined ? 'N/A' : `${currentStreak} days`,
      color: t.accent2,
      ring: currentStreak !== null && currentStreak !== undefined
    },
    {
      label: 'Longest Streak',
      value: longestStreak === null || longestStreak === undefined ? 'N/A' : `${longestStreak} days`,
      color: t.accent
    }
  ];

  const statsSvg = statCards
    .map((item, idx) => {
      const x = 28 + idx * 266;
      const isNA = item.value === 'N/A';
      return `
      <g class="anim-fade" style="animation-delay: ${(0.25 + idx * 0.08).toFixed(2)}s">
        <rect x="${x}" y="${statY}" width="252" height="44" rx="9" fill="${t.bgAlt}" stroke="${t.border}" stroke-width="1" />
        ${item.ring ? `<circle cx="${x + 22}" cy="${statY + 22}" r="6" fill="none" stroke="${t.accent2}" stroke-width="2" class="streak-ring" />` : ''}
        <text x="${x + (item.ring ? 36 : 16)}" y="${statY + 20}" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="${isNA ? t.muted : item.color}">${esc(item.value)}</text>
        <text x="${x + (item.ring ? 36 : 16)}" y="${statY + 35}" font-family="${FONT_SANS}" font-size="11" fill="${t.muted}">${esc(item.label)}</text>
      </g>`;
    })
    .join('');

  const rightText = data.isSample
    ? 'SAMPLE MODE (LOCAL TEST)'
    : hasCalendar
      ? `52 WEEKS • @${config.username}`
      : `REQUIRES GITHUB_TOKEN • @${config.username}`;

  const body = `
  ${cardFrame({ width, height, t })}
  ${sectionHeader({
    kicker: '07 // CONTRIBUTION CALENDAR',
    title: 'Contributions & Streak Activity',
    rightText,
    t
  })}
  ${calendarSvg}
  ${statsSvg}
  `;

  return svgDocument({
    id: 'contributions-card',
    width,
    height,
    title: 'Contribution Calendar and Streak',
    desc: hasCalendar
      ? `${total} contributions in the past year, current streak ${currentStreak} days, longest streak ${longestStreak} days.`
      : `Contribution calendar for ${config.username} requires GITHUB_TOKEN.`,
    fontCss,
    styles,
    body,
    t
  });
}
