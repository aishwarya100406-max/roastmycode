// Parsing helpers shared across the review UI.

const SCORE_RE = /\*\*\s*Score:\s*(\d{1,2})\s*\/\s*10\s*\*\*/i;

export function extractScore(text = '') {
  const m = text.match(SCORE_RE) || text.match(/Score:\s*(\d{1,2})\s*\/\s*10/i);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  return n >= 0 && n <= 10 ? n : null;
}

// Remove the score marker line so it isn't shown twice (badge + text).
export function stripScoreLine(text = '') {
  return text
    .replace(SCORE_RE, '')
    .replace(/^\s*Score:\s*\d{1,2}\s*\/\s*10\s*$/gim, '')
    .replace(/\n{3,}/g, '\n\n');
}

// Pull the rewritten code (last fenced block in the review) for the diff view.
export function extractRewrite(text = '') {
  const re = /```[\w+#.-]*\n([\s\S]*?)```/g;
  let last = null;
  let m;
  while ((m = re.exec(text)) !== null) last = m[1];
  return last ? last.replace(/\n$/, '') : null;
}

// Winner from a compare result.
export function extractWinner(text = '') {
  const m = text.match(/\*\*\s*Winner:\s*(A|B|Tie)\s*\*\*/i) ||
    text.match(/Winner:\s*(A|B|Tie)/i);
  return m ? m[1].toUpperCase() : null;
}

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

export function langFromFilename(name = '') {
  const ext = name.split('.').pop()?.toLowerCase();
  return EXT_LANG[ext] || null;
}
