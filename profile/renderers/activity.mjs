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
    .head-pulse { animation: pulseSoft 2.4s ease-in-out infinite; }
  `;

  const railX = 48;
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
      `<line x1="${railX}" y1="${rowStart}" x2="${railX}" y2="${lineBottom}" stroke="${t.border}" stroke-width="2" />`
    );

    entries.forEach((ev, idx) => {
      const y = rowStart + idx * rowStep;
      const kind = ev.kind || (ev.type === 'branch' ? 'CREATE' : ev.type === 'merge' ? 'PR' : 'PUSH');
      const isAccent2 = kind === 'CREATE' || kind === 'PR';
      const nodeColor = isAccent2 ? t.cyan || t.accent2 : t.accent;

      const kindPill = pill({
        x: 68,
        y: y - 10,
        text: kind,
        fill: t.card || t.bgAlt,
        stroke: nodeColor,
        textColor: nodeColor,
        height: 20,
        fontSize: 9.5
      });

      const repoBadge = pill({
        x: 68 + kindPill.width + 8,
        y: y - 10,
        text: truncate(ev.repo, 18),
        fill: t.bgAlt,
        stroke: t.border,
        textColor: t.text,
        height: 20,
        fontSize: 10
      });

      const msgX = 68 + kindPill.width + 8 + repoBadge.width + 10;
      const maxMsgChars = Math.max(22, Math.floor((720 - msgX) / 6.7));

      rowsSvg.push(`
      <g class="anim-fade" style="animation-delay: ${(0.08 + idx * 0.08).toFixed(2)}s">
        <circle cx="${railX}" cy="${y}" r="5" fill="${t.bg}" stroke="${nodeColor}" stroke-width="2.5" />
        ${idx === 0 ? `<circle cx="${railX}" cy="${y}" r="2" fill="${t.cyan || t.accent2}" class="head-pulse" />` : ''}
        ${kindPill.svg}
        ${repoBadge.svg}
        <text x="${msgX}" y="${y + 4}" font-family="${FONT_SANS}" font-size="12.5" fill="${t.secondary || t.muted}">${esc(truncate(ev.message, maxMsgChars))}</text>
        <text x="812" y="${y + 4}" text-anchor="end" font-family="${FONT_MONO}" font-size="11" fill="${t.muted}">${esc(ev.date)}</text>
      </g>`);
    });
  }

  const body = `
  ${cardFrame({ width, height, t })}
  ${sectionHeader({
    kicker: '03 // RECENT GITHUB ACTIVITY',
    title: 'Recent GitHub Activity',
    rightText: isSample ? 'SAMPLE MODE (LOCAL TEST)' : 'LIVE PUBLIC EVENTS',
    t
  })}
  <g>${graphPaths.join('')}</g>
  ${rowsSvg.join('')}
  `;

  return svgDocument({
    id: 'activity-card',
    width,
    height,
    title: 'Recent GitHub Activity',
    desc: `Timeline showing ${entries.length} recent public GitHub events for ${config.username}.`,
    fontCss,
    styles,
    body,
    t
  });
}
