import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getEmbeddedFontCss } from './lib/fonts.mjs';
import { renderHeader } from './renderers/header.mjs';
import { renderAbout } from './renderers/about.mjs';
import { renderActivity } from './renderers/activity.mjs';
import { renderStack } from './renderers/stack.mjs';
import { renderStats } from './renderers/stats.mjs';
import { renderLanguages } from './renderers/languages.mjs';
import { renderContributions } from './renderers/contributions.mjs';
import { getFeaturedRepos, renderProjectCard, renderProjectsHeader } from './renderers/projects.mjs';
import { renderFooter, renderFooterButton } from './renderers/footer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data.json');
const SAMPLE_PATH = path.join(__dirname, 'sample-data.json');
const CARDS_DIR = path.join(__dirname, 'cards');

const CARDS = [
  { id: '01-header', render: renderHeader },
  { id: '02-about', render: renderAbout },
  { id: '03-activity', render: renderActivity },
  { id: '04-stack', render: renderStack },
  { id: '05-stats', render: renderStats },
  { id: '06-languages', render: renderLanguages },
  { id: '07-contributions', render: renderContributions },
  { id: '08-projects', render: renderProjectsHeader },
  { id: '09-footer', render: renderFooter }
];

async function readData() {
  try {
    return JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
  } catch {
    console.warn('profile/data.json not found; falling back to profile/sample-data.json');
    return JSON.parse(await fs.readFile(SAMPLE_PATH, 'utf8'));
  }
}

async function main() {
  const [config, data, fontCss] = await Promise.all([
    fs.readFile(CONFIG_PATH, 'utf8').then(JSON.parse),
    readData(),
    getEmbeddedFontCss()
  ]);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const themes = ['light', 'dark'];
  let count = 0;

  for (const card of CARDS) {
    for (const themeName of themes) {
      const t = config.theme[themeName];
      const svg = card.render({ config, data, t, themeName, fontCss });
      const outPath = path.join(CARDS_DIR, `${card.id}-${themeName}.svg`);
      await fs.writeFile(outPath, svg, 'utf8');
      count += 1;
    }
  }

  const repos = getFeaturedRepos(data, config);
  for (let idx = 0; idx < repos.length; idx += 1) {
    const repo = repos[idx];
    for (const themeName of themes) {
      const t = config.theme[themeName];
      const svg = renderProjectCard({ repo, idx, config, t, fontCss });
      const outPath = path.join(CARDS_DIR, `08-proj-${idx + 1}-${themeName}.svg`);
      await fs.writeFile(outPath, svg, 'utf8');
      count += 1;
    }
  }

  for (const link of (config.profile.links || []).slice(0, 3)) {
    const slug = String(link.label).toLowerCase();
    for (const themeName of themes) {
      const t = config.theme[themeName];
      const svg = renderFooterButton({ link, t, fontCss: '' });
      const outPath = path.join(CARDS_DIR, `09-btn-${slug}-${themeName}.svg`);
      await fs.writeFile(outPath, svg, 'utf8');
      count += 1;
    }
  }

  console.log(`Rendered ${count} SVG files in profile/cards/`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
