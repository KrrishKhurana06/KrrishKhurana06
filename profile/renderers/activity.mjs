import {
  FONT_MONO,
  FONT_SANS,
  cardFrame,
  esc,
  pill,
  sectionHeader,
  svgDocument,
  truncate
} from '../lib/svg.mjs';

export function renderActivity({ config, data, t, fontCss }) {
  const width = 840;
  const height = 290;
  const entries = (data.activity || []).slice(0, 5);
  const isSample = Boolean(data.isSample);

  const styles = `
    .head-pulse { animation: pulseSoft 1.8s ease-in-out infinite; }
  `;

  const railX = 48;
  const branchX = 72;
  const rowStart = 88;
  const rowStep = 38;

  const graphPaths = [];
  const rowsSvg = [];

  if (entries.length === 0) {
    rowsSvg.push(
      `<text x="48" y="130" font-family="${FONT_MONO}" font-size="13" fill="${t.muted}">No recent public GitHub events found for @${esc(config.username)}.</text>`
    );
  } else {
    const lineBottom = rowStart + (entries.length - 1) * rowStep;
    graphPaths.push(
      `<line x1="${railX}" y1="${rowStart}" x2="${railX}" y2="${lineBottom}" stroke="${t.accent}" stroke-width="2" />`
    );

    entries.forEach((ev, idx) => {
      const y = rowStart + idx * rowStep;
      const isBranch = ev.type === 'branch' || ev.type === 'merge';
      const nodeX = isBranch ? branchX : railX;
      const nodeColor = isBranch ? t.accent2 : t.accent;

      if (isBranch) {
        graphPaths.push(
          `<path d="M ${railX} ${Math.max(rowStart, y - 18)} C ${railX} ${y - 6}, ${branchX} ${y - 12}, ${branchX} ${y} C ${branchX} ${y + 12}, ${railX} ${y + 6}, ${railX} ${Math.min(lineBottom, y + 18)}" fill="none" stroke="${t.accent2}" stroke-width="2" />`
        );
      }

      const branchBadge = pill({
        x: 162,
        y: y - 11,
        text: truncate(ev.repo, 18),
        fill: t.bgAlt,
        stroke: isBranch ? t.accent2 : t.border,
        textColor: isBranch ? t.accent2 : t.text,
        height: 20,
        fontSize: 10
      });

      const msgX = 162 + branchBadge.width + 10;
      const maxMsgChars = Math.max(24, Math.floor((730 - msgX) / 6.8));

      rowsSvg.push(`
      <g class="anim-fade" style="animation-delay: ${(0.1 + idx * 0.09).toFixed(2)}s">
        <circle cx="${nodeX}" cy="${y}" r="5.5" fill="${t.bg}" stroke="${nodeColor}" stroke-width="2.5" />
        ${idx === 0 ? `<circle cx="${nodeX}" cy="${y}" r="2.2" fill="${t.accent2}" class="head-pulse" />` : ''}
        <text x="94" y="${y + 4}" font-family="${FONT_MONO}" font-size="11.5" font-weight="700" fill="${t.accent}">${esc(ev.sha)}</text>
        ${branchBadge.svg}
        <text x="${msgX}" y="${y + 4}" font-family="${FONT_SANS}" font-size="12.5" fill="${t.text}">${esc(truncate(ev.message, maxMsgChars))}</text>
        <text x="812" y="${y + 4}" text-anchor="end" font-family="${FONT_MONO}" font-size="11" fill="${t.muted}">${esc(ev.date)}</text>
      </g>`);
    });
  }

  const body = `
  ${cardFrame({ width, height, t })}
  ${sectionHeader({
    kicker: '03 // GIT LOG --GRAPH',
    title: 'Recent Git Activity Timeline',
    rightText: isSample ? 'SAMPLE DATA' : 'LIVE PUBLIC EVENTS',
    t
  })}
  <g>${graphPaths.join('')}</g>
  ${rowsSvg.join('')}
  `;

  return svgDocument({
    id: 'activity-card',
    width,
    height,
    title: 'Git Activity Timeline',
    desc: `Git log graph timeline showing ${entries.length} recent events for ${config.username}.`,
    fontCss,
    styles,
    body,
    t
  });
}
