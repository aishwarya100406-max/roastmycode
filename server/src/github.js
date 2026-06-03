// Helpers for importing source from GitHub (single files and PR diffs).
// Uses Node's global fetch (Node 18+). A GITHUB_TOKEN env var is optional and
// only raises the anonymous rate limit.

const EXT_LANG = {
  py: 'Python',
  js: 'JavaScript',
  jsx: 'JavaScript',
  mjs: 'JavaScript',
  cjs: 'JavaScript',
  ts: 'TypeScript',
  tsx: 'TypeScript',
  java: 'Java',
  cpp: 'C++',
  cc: 'C++',
  cxx: 'C++',
  hpp: 'C++',
  h: 'C++',
  go: 'Go',
};

export function languageFromFilename(name = '') {
  const ext = name.split('.').pop()?.toLowerCase();
  return EXT_LANG[ext] || null;
}

function ghHeaders() {
  const h = { 'User-Agent': 'RoastMyCode' };
  if (process.env.GITHUB_TOKEN) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

/**
 * Accepts a github.com blob URL or a raw.githubusercontent.com URL and
 * returns { code, language, filename }.
 */
export async function fetchFileSource(url) {
  let rawUrl = url.trim();

  // https://github.com/owner/repo/blob/branch/path -> raw URL
  const blob = rawUrl.match(
    /^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/
  );
  if (blob) {
    rawUrl = `https://raw.githubusercontent.com/${blob[1]}/${blob[2]}/${blob[3]}`;
  } else if (!/^https?:\/\/raw\.githubusercontent\.com\//.test(rawUrl)) {
    throw new Error('Provide a GitHub file URL (github.com/.../blob/... )');
  }

  const res = await fetch(rawUrl, { headers: ghHeaders() });
  if (!res.ok) {
    throw new Error(`Could not fetch file (HTTP ${res.status})`);
  }
  const code = await res.text();
  const filename = decodeURIComponent(rawUrl.split('/').pop() || 'file');
  return { code, language: languageFromFilename(filename), filename };
}

/** Parse github.com/owner/repo/pull/123 -> { owner, repo, number }. */
export function parsePrUrl(url) {
  const m = String(url)
    .trim()
    .match(/github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)/);
  if (!m) throw new Error('Provide a GitHub pull request URL (.../pull/123)');
  return { owner: m[1], repo: m[2], number: Number(m[3]) };
}

const MAX_DIFF_CHARS = 14000;

/**
 * Fetches a PR's metadata + unified diff. Truncates very large diffs so we
 * stay within the model's context window.
 */
export async function fetchPrDiff(url) {
  const { owner, repo, number } = parsePrUrl(url);
  const base = `https://api.github.com/repos/${owner}/${repo}/pulls/${number}`;

  const [metaRes, diffRes] = await Promise.all([
    fetch(base, { headers: { ...ghHeaders(), Accept: 'application/vnd.github+json' } }),
    fetch(base, { headers: { ...ghHeaders(), Accept: 'application/vnd.github.v3.diff' } }),
  ]);

  if (metaRes.status === 404 || diffRes.status === 404) {
    throw new Error('PR not found (is the repo public?)');
  }
  if (metaRes.status === 403 || diffRes.status === 403) {
    throw new Error('GitHub rate limit hit — try again later or set GITHUB_TOKEN');
  }
  if (!diffRes.ok) throw new Error(`Could not fetch PR diff (HTTP ${diffRes.status})`);

  const meta = await metaRes.json().catch(() => ({}));
  let diff = await diffRes.text();
  let truncated = false;
  if (diff.length > MAX_DIFF_CHARS) {
    diff = diff.slice(0, MAX_DIFF_CHARS);
    truncated = true;
  }

  return {
    title: meta.title || `PR #${number}`,
    repo: `${owner}/${repo}`,
    number,
    diff,
    truncated,
  };
}
