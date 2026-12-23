import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const SAMPLE_PATH = path.join(__dirname, 'sample-data.json');
const DATA_PATH = path.join(__dirname, 'data.json');
const AVATAR_CACHE_PATH = path.join(__dirname, 'avatar.png');

const LANGUAGE_COLORS = {
  Python: '#3572A5',
  JavaScript: '#F7DF1E',
  TypeScript: '#3178C6',
  HTML: '#E34F26',
  CSS: '#663399',
  SCSS: '#C6538C',
  Shell: '#89E051',
  Dockerfile: '#384D54',
  Jupyter: '#DA5B0B',
  'Jupyter Notebook': '#DA5B0B',
  Markdown: '#8B949E'
};

const GRAPHQL_QUERY = `
query UserProfile($login: String!) {
  user(login: $login) {
    login
    name
    avatarUrl
    bio
    createdAt
    followers {
      totalCount
    }
    following {
      totalCount
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: UPDATED_AT, direction: DESC }
    ) {
      totalCount
      nodes {
        name
        description
        url
        stargazerCount
        forkCount
        updatedAt
        isArchived
        primaryLanguage {
          name
          color
        }
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
    repositoriesContributedTo(
      first: 1
      contributionTypes: [COMMIT, PULL_REQUEST, ISSUE, REPOSITORY]
    ) {
      totalCount
    }
    pullRequests(first: 1) {
      totalCount
    }
    issues(first: 1) {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
            color
          }
        }
      }
    }
  }
}
`;

function computeStreaks(weeks) {
  const days = weeks
    .flatMap((w) => w.contributionDays || [])
    .sort((a, b) => a.date.localeCompare(b.date));

  let longestStreak = 0;
  let running = 0;
  for (const day of days) {
    if (day.contributionCount > 0) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 0;
    }
  }

  let currentStreak = 0;
  for (let i = days.length - 1; i >= 0; i -= 1) {
    const day = days[i];
    if (day.contributionCount > 0) {
      currentStreak += 1;
    } else if (i === days.length - 1) {
      continue;
    } else {
      break;
    }
  }

  return { currentStreak, longestStreak };
}

function buildSampleWeeks() {
  const weeks = [];
  const today = new Date('2026-12-23T00:00:00Z');
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 52 * 7 + 1);

  for (let w = 0; w < 52; w += 1) {
    const contributionDays = [];
    for (let d = 0; d < 7; d += 1) {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + w * 7 + d);
      const seed = (w * 7 + d * 13) % 11;
      const count = seed < 3 ? 0 : seed < 6 ? 1 : seed < 8 ? 3 : seed < 10 ? 5 : 8;
      const level =
        count === 0
          ? 'NONE'
          : count <= 1
            ? 'FIRST_QUARTILE'
            : count <= 3
              ? 'SECOND_QUARTILE'
              : count <= 5
                ? 'THIRD_QUARTILE'
                : 'FOURTH_QUARTILE';
      contributionDays.push({
        date: date.toISOString().slice(0, 10),
        contributionCount: count,
        contributionLevel: level
      });
    }
    weeks.push({ contributionDays });
  }
  return weeks;
}

function aggregateLanguagesFromGraphQL(repos) {
  const totals = new Map();
  let grandTotal = 0;

  for (const repo of repos) {
    const edges = repo.languages?.edges || [];
    for (const edge of edges) {
      const name = edge.node?.name;
      const color = edge.node?.color || LANGUAGE_COLORS[name] || '#8B949E';
      const size = edge.size || 0;
      if (!name || size <= 0) continue;
      grandTotal += size;
      const prev = totals.get(name) || { name, color, bytes: 0 };
      prev.bytes += size;
      totals.set(name, prev);
    }
  }

  return finalizeLanguagePercentages(totals, grandTotal);
}

function finalizeLanguagePercentages(totals, grandTotal) {
  if (grandTotal === 0) return [];

  const sorted = [...totals.values()].sort((a, b) => b.bytes - a.bytes);
  const top = sorted.slice(0, 6);
  const restBytes = sorted.slice(6).reduce((acc, item) => acc + item.bytes, 0);
  if (restBytes > 0) {
    top.push({ name: 'Other', color: '#8B949E', bytes: restBytes });
  }

  return top.map((item) => ({
    name: item.name,
    color: item.color,
    bytes: item.bytes,
    percent: Number(((item.bytes / grandTotal) * 100).toFixed(1))
  }));
}

function parseEventsToActivity(events, username) {
  const entries = [];
  const seen = new Set();

  for (const ev of events) {
    if (entries.length >= 5) break;
    const repo = (ev.repo?.name || `${username}/repo`).replace(`${username}/`, '');
    const date = (ev.created_at || '').slice(0, 10);
    let kind = 'EVENT';
    let message = `${ev.type} on ${repo}`;
    let type = 'commit';

    if (ev.type === 'PushEvent') {
      const commits = ev.payload?.commits || [];
      const count = ev.payload?.size || commits.length || 1;
      const msg = commits[0]?.message?.split('\n')[0] || `Pushed ${count} commit${count === 1 ? '' : 's'} to ${repo}`;
      kind = 'PUSH';
      message = msg.slice(0, 56);
      type = 'commit';
    } else if (ev.type === 'CreateEvent') {
      const refType = ev.payload?.ref_type || 'repository';
      kind = 'CREATE';
      message = `Created ${refType}${ev.payload?.ref ? ` (${ev.payload.ref})` : ''} in ${repo}`.slice(0, 56);
      type = 'branch';
    } else if (ev.type === 'PullRequestEvent') {
      const action = ev.payload?.action || 'opened';
      const title = ev.payload?.pull_request?.title || `Pull request in ${repo}`;
      kind = 'PR';
      message = `${action}: ${title}`.slice(0, 56);
      type = 'merge';
    } else if (ev.type === 'WatchEvent' || ev.type === 'ForkEvent') {
      kind = ev.type === 'ForkEvent' ? 'FORK' : 'STAR';
      message = `${ev.type === 'ForkEvent' ? 'Forked' : 'Starred'} ${ev.repo?.name || repo}`.slice(0, 56);
      type = 'tag';
    }

    const dedupeKey = `${kind}:${repo}:${message}:${date}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    entries.push({ kind, repo, message, date, type });
  }
  return entries;
}

async function fetchAndEmbedAvatar(avatarUrl) {
  let imgBuffer = null;

  if (avatarUrl) {
    try {
      const res = await fetch(avatarUrl, {
        headers: { 'User-Agent': 'KrrishKhurana06-profile' }
      });
      if (res.ok) {
        imgBuffer = Buffer.from(await res.arrayBuffer());
        await fs.writeFile(AVATAR_CACHE_PATH, imgBuffer);
      }
    } catch {
      // Fall back to cached avatar if offline
    }
  }

  if (!imgBuffer) {
    try {
      imgBuffer = await fs.readFile(AVATAR_CACHE_PATH);
    } catch {
      return null;
    }
  }

  const meta = await sharp(imgBuffer).metadata();
  const optimized = await sharp(imgBuffer)
    .resize(320, 320, { fit: 'cover', position: 'centre' })
    .jpeg({ quality: 90, mozjpeg: true })
    .toBuffer();
  const dataUri = `data:image/jpeg;base64,${optimized.toString('base64')}`;

  return {
    source: avatarUrl || 'profile/avatar.png',
    width: meta.width || 460,
    height: meta.height || 460,
    format: meta.format || 'png',
    dataUri
  };
}

async function fetchJson(url, headers = {}) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'KrrishKhurana06-profile',
      Accept: 'application/vnd.github+json',
      ...headers
    }
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status} from ${url}: ${text.slice(0, 200)}`);
  }
  return res.json();
}

async function fetchGraphQL(username, token) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      'User-Agent': 'KrrishKhurana06-profile',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      query: GRAPHQL_QUERY,
      variables: { login: username }
    })
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GraphQL HTTP ${res.status}: ${text.slice(0, 200)}`);
  }

  const payload = await res.json();
  if (payload.errors?.length) {
    throw new Error(`GraphQL error: ${payload.errors.map((e) => e.message).join('; ')}`);
  }
  if (!payload.data?.user) {
    throw new Error(`GraphQL user "${username}" not found`);
  }
  return payload.data.user;
}

async function main() {
  const useSample = process.argv.includes('--sample');
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const username = config.username;
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

  if (useSample) {
    const sample = JSON.parse(await fs.readFile(SAMPLE_PATH, 'utf8'));
    const weeks = sample.contributions?.weeks?.length ? sample.contributions.weeks : buildSampleWeeks();
    const avatar = await fetchAndEmbedAvatar(null);
    const out = {
      ...sample,
      isSample: true,
      graphqlAvailable: false,
      sampleNote: 'Generated in --sample mode for local testing only.',
      fetchedAt: new Date().toISOString(),
      avatar,
      contributions: {
        total: sample.contributions?.total ?? sample.stats?.totalCommits ?? 0,
        weeks
      },
      activity: [
        { sha: 'a1b2c3d', repo: 'HRMS-AI-CHATBOT', branch: 'main', message: 'Sample: RAG retrieval pipeline update', date: '2026-12-19', type: 'commit' },
        { sha: 'e4f5a6b', repo: 'InterviewAI-', branch: 'feat/analytics', message: 'Sample: interview scoring dashboard', date: '2026-12-15', type: 'branch' },
        { sha: '7c8d9e0', repo: 'ResumeIQ', branch: 'main', message: 'Sample: ATS keyword gap detector', date: '2026-12-10', type: 'merge' },
        { sha: '1f2a3b4', repo: 'KrrishKhurana06', branch: 'main', message: 'Sample: automated SVG profile cards', date: '2026-12-05', type: 'commit' }
      ]
    };
    await fs.writeFile(DATA_PATH, JSON.stringify(out, null, 2));
    console.log(`Wrote sample test data to ${path.relative(ROOT, DATA_PATH)}`);
    return;
  }

  let events = [];
  try {
    const rawEvents = await fetchJson(
      `https://api.github.com/users/${username}/events/public?per_page=30`,
      token ? { Authorization: `Bearer ${token}` } : {}
    );
    events = parseEventsToActivity(rawEvents, username);
  } catch (err) {
    console.warn(`Warning: failed to fetch public events: ${err.message}`);
  }

  if (token) {
    console.log(`Fetching real GitHub GraphQL data for ${username}...`);
    const user = await fetchGraphQL(username, token);
    const repos = (user.repositories?.nodes || []).filter((r) => !r.isArchived);
    const totalStars = repos.reduce((sum, r) => sum + (r.stargazerCount || 0), 0);
    const totalForks = repos.reduce((sum, r) => sum + (r.forkCount || 0), 0);
    const weeks = user.contributionsCollection?.contributionCalendar?.weeks || [];
    const { currentStreak, longestStreak } = computeStreaks(weeks);
    const languages = aggregateLanguagesFromGraphQL(repos);
    const avatar = await fetchAndEmbedAvatar(user.avatarUrl);

    const out = {
      username,
      isSample: false,
      graphqlAvailable: true,
      fetchedAt: new Date().toISOString(),
      profile: {
        login: user.login,
        name: user.name || config.profile.name,
        avatarUrl: user.avatarUrl,
        bio: user.bio || config.profile.role,
        followers: user.followers?.totalCount ?? 0,
        following: user.following?.totalCount ?? 0,
        publicRepos: user.repositories?.totalCount ?? repos.length,
        createdAt: user.createdAt
      },
      avatar,
      stats: {
        totalStars,
        totalForks,
        totalCommits:
          (user.contributionsCollection?.totalCommitContributions ?? 0) +
          (user.contributionsCollection?.restrictedContributionsCount ?? 0),
        pullRequests: user.pullRequests?.totalCount ?? 0,
        issues: user.issues?.totalCount ?? 0,
        contributedTo: user.repositoriesContributedTo?.totalCount ?? 0,
        currentStreak,
        longestStreak
      },
      languages,
      repositories: repos.map((r) => ({
        name: r.name,
        stars: r.stargazerCount || 0,
        forks: r.forkCount || 0,
        language: r.primaryLanguage?.name || 'Markdown',
        languageColor: r.primaryLanguage?.color || LANGUAGE_COLORS[r.primaryLanguage?.name] || '#8B949E',
        description: r.description || '',
        url: r.url,
        updatedAt: r.updatedAt
      })),
      contributions: {
        total: user.contributionsCollection?.contributionCalendar?.totalContributions ?? 0,
        weeks
      },
      activity: events
    };

    await fs.writeFile(DATA_PATH, JSON.stringify(out, null, 2));
    console.log(`Wrote live GraphQL + REST data to ${path.relative(ROOT, DATA_PATH)}`);
    return;
  }

  // Unauthenticated production mode: fetch real REST data only; never inject sample numbers.
  console.log(`GITHUB_TOKEN not set; fetching live public REST data for ${username} (GraphQL-only metrics marked unavailable)...`);
  const restUser = await fetchJson(`https://api.github.com/users/${username}`);
  const restRepos = await fetchJson(
    `https://api.github.com/users/${username}/repos?sort=updated&per_page=100`
  );
  const ownedRepos = restRepos.filter((r) => !r.fork && !r.archived);
  const avatar = await fetchAndEmbedAvatar(restUser.avatar_url);

  const totalStars = ownedRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const totalForks = ownedRepos.reduce((sum, r) => sum + (r.forks_count || 0), 0);

  // Fetch real per-repository language bytes via REST
  const langTotals = new Map();
  let langGrandTotal = 0;
  for (const r of ownedRepos) {
    try {
      const repoLangs = await fetchJson(r.languages_url);
      for (const [name, bytes] of Object.entries(repoLangs)) {
        if (!bytes || bytes <= 0) continue;
        langGrandTotal += bytes;
        const prev = langTotals.get(name) || {
          name,
          color: LANGUAGE_COLORS[name] || '#8B949E',
          bytes: 0
        };
        prev.bytes += bytes;
        langTotals.set(name, prev);
      }
    } catch (err) {
      console.warn(`Warning: failed to fetch languages for ${r.name}: ${err.message}`);
    }
  }
  const languages = finalizeLanguagePercentages(langTotals, langGrandTotal);

  let pullRequests = null;
  let issues = null;
  try {
    const [prRes, issueRes] = await Promise.all([
      fetchJson(`https://api.github.com/search/issues?q=author:${username}+type:pr`),
      fetchJson(`https://api.github.com/search/issues?q=author:${username}+type:issue`)
    ]);
    pullRequests = prRes.total_count ?? null;
    issues = issueRes.total_count ?? null;
  } catch (err) {
    console.warn(`Warning: failed to fetch PR/issue counts: ${err.message}`);
  }

  const out = {
    username,
    isSample: false,
    graphqlAvailable: false,
    fetchedAt: new Date().toISOString(),
    profile: {
      login: restUser.login,
      name: restUser.name || config.profile.name,
      avatarUrl: restUser.avatar_url,
      bio: restUser.bio || config.profile.role,
      followers: restUser.followers ?? 0,
      following: restUser.following ?? 0,
      publicRepos: restUser.public_repos ?? ownedRepos.length,
      createdAt: restUser.created_at
    },
    avatar,
    stats: {
      totalStars,
      totalForks,
      totalCommits: null,
      pullRequests,
      issues,
      contributedTo: null,
      currentStreak: null,
      longestStreak: null
    },
    languages,
    repositories: ownedRepos.map((r) => ({
      name: r.name,
      stars: r.stargazers_count || 0,
      forks: r.forks_count || 0,
      language: r.language || 'Markdown',
      languageColor: LANGUAGE_COLORS[r.language] || '#8B949E',
      description: r.description || '',
      url: r.html_url,
      updatedAt: r.updated_at
    })),
    contributions: {
      total: null,
      weeks: []
    },
    activity: events
  };

  await fs.writeFile(DATA_PATH, JSON.stringify(out, null, 2));
  console.log(`Wrote live REST data (no sample fallback) to ${path.relative(ROOT, DATA_PATH)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
