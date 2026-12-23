import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { XMLValidator } from 'fast-xml-parser';
import { getEmbeddedFontCss } from '../lib/fonts.mjs';
import { renderContributions } from '../renderers/contributions.mjs';
import { renderFooterButton } from '../renderers/footer.mjs';
import { renderHeader } from '../renderers/header.mjs';
import { renderStats } from '../renderers/stats.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const PROFILE_DIR = path.resolve(__dirname, '..');

test('production data.json never contains sample-mode flag', async () => {
  const data = JSON.parse(await fs.readFile(path.join(PROFILE_DIR, 'data.json'), 'utf8'));
  assert.equal(data.isSample, false);
  assert.ok(data.avatar?.dataUri?.startsWith('data:image/jpeg;base64,'));
});

test('renderStats displays N/A instead of 0 for null metrics', async () => {
  const config = JSON.parse(await fs.readFile(path.join(PROFILE_DIR, 'config.json'), 'utf8'));
  const fontCss = await getEmbeddedFontCss();
  const svg = renderStats({
    config,
    data: {
      isSample: false,
      graphqlAvailable: false,
      profile: { publicRepos: 5, followers: 1 },
      stats: {
        totalStars: 1,
        totalForks: 0,
        totalCommits: null,
        pullRequests: 0,
        issues: 0,
        contributedTo: null
      }
    },
    t: config.theme.dark,
    fontCss
  });
  assert.ok(svg.includes('>N/A<'));
  assert.ok(!svg.includes('>612<'));
});

test('renderContributions renders unavailable notice when weeks are empty', async () => {
  const config = JSON.parse(await fs.readFile(path.join(PROFILE_DIR, 'config.json'), 'utf8'));
  const fontCss = await getEmbeddedFontCss();
  const svg = renderContributions({
    config,
    data: {
      isSample: false,
      stats: { currentStreak: null, longestStreak: null },
      contributions: { total: null, weeks: [] }
    },
    t: config.theme.dark,
    themeName: 'dark',
    fontCss
  });
  assert.ok(svg.includes('Contribution calendar unavailable without GITHUB_TOKEN'));
  assert.ok(!svg.includes('class="wk-cell'));
});

test('language percentages sum to ~100%', async () => {
  const data = JSON.parse(await fs.readFile(path.join(PROFILE_DIR, 'data.json'), 'utf8'));
  const sum = data.languages.reduce((acc, l) => acc + l.percent, 0);
  assert.ok(sum >= 99.5 && sum <= 100.5, `Expected sum ~100%, got ${sum}`);
});

test('README references existing SVGs, independent repo links, and 3 contact links', async () => {
  const readme = await fs.readFile(path.join(ROOT, 'README.md'), 'utf8');
  assert.ok(!readme.includes('shields.io'));

  for (const repo of ['HRMS-AI-CHATBOT', 'InterviewAI-', 'ResumeIQ']) {
    assert.ok(
      readme.includes(`href="https://github.com/KrrishKhurana06/${repo}"`),
      `Missing independent repo link for ${repo}`
    );
  }

  for (const url of [
    'https://github.com/KrrishKhurana06',
    'https://www.linkedin.com/in/krrishkhurana06/',
    'mailto:khuranakrrish086@gmail.com'
  ]) {
    assert.ok(readme.includes(`href="${url}"`), `Missing contact link ${url}`);
  }

  const refs = [...readme.matchAll(/profile\/cards\/[a-z0-9-]+\.svg/g)].map((m) => m[0]);
  assert.ok(refs.length >= 30);
  for (const rel of new Set(refs)) {
    await fs.access(path.join(ROOT, rel));
  }
});

test('rendering is deterministic across identical invocations', async () => {
  const config = JSON.parse(await fs.readFile(path.join(PROFILE_DIR, 'config.json'), 'utf8'));
  const data = JSON.parse(await fs.readFile(path.join(PROFILE_DIR, 'data.json'), 'utf8'));
  const fontCss = await getEmbeddedFontCss();

  const a = renderHeader({ config, data, t: config.theme.dark, fontCss });
  const b = renderHeader({ config, data, t: config.theme.dark, fontCss });
  assert.equal(a, b);

  const btnA = renderFooterButton({ link: config.profile.links[0], t: config.theme.dark, fontCss: '' });
  const btnB = renderFooterButton({ link: config.profile.links[0], t: config.theme.dark, fontCss: '' });
  assert.equal(btnA, btnB);
  assert.ok(Buffer.byteLength(btnA, 'utf8') < 5120);
});

test('all generated SVGs are valid XML with reduced-motion support', async () => {
  const cardsDir = path.join(PROFILE_DIR, 'cards');
  const files = (await fs.readdir(cardsDir)).filter((f) => f.endsWith('.svg'));
  assert.equal(files.length, 30);
  for (const file of files) {
    const xml = await fs.readFile(path.join(cardsDir, file), 'utf8');
    assert.equal(XMLValidator.validate(xml), true, `${file} failed XML validation`);
    assert.ok(xml.includes('prefers-reduced-motion: reduce'), `${file} missing reduced-motion`);
  }
});
