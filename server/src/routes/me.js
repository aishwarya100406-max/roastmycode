import { Router } from 'express';
import db from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();

const allReviews = db.prepare(`
  SELECT score, language, level, created_at
  FROM reviews WHERE user_id = ? ORDER BY created_at ASC
`);

// UTC day string (YYYY-MM-DD) from a SQLite datetime ('YYYY-MM-DD HH:MM:SS').
const dayOf = (ts) => ts.slice(0, 10);

function computeStreaks(days) {
  // days: sorted ascending array of unique 'YYYY-MM-DD' strings.
  if (days.length === 0) return { current: 0, longest: 0 };

  const toNum = (d) => {
    const [y, m, day] = d.split('-').map(Number);
    return Date.UTC(y, m - 1, day);
  };
  const DAY = 86400000;

  let longest = 1;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    if (toNum(days[i]) - toNum(days[i - 1]) === DAY) run += 1;
    else run = 1;
    longest = Math.max(longest, run);
  }

  // Current streak: walk back from today (or yesterday) while days are contiguous.
  const todayNum = Date.UTC(
    new Date().getUTCFullYear(),
    new Date().getUTCMonth(),
    new Date().getUTCDate()
  );
  const set = new Set(days.map(toNum));
  let current = 0;
  // Allow the streak to be "alive" if the last activity was today or yesterday.
  let cursor = set.has(todayNum) ? todayNum : todayNum - DAY;
  while (set.has(cursor)) {
    current += 1;
    cursor -= DAY;
  }
  return { current, longest };
}

// GET /api/me/stats — per-user gamification dashboard data.
router.get('/me/stats', requireAuth, (req, res) => {
  const rows = allReviews.all(req.user.id);

  const days = [...new Set(rows.map((r) => dayOf(r.created_at)))].sort();
  const { current, longest } = computeStreaks(days);

  const scored = rows.filter((r) => typeof r.score === 'number');
  const avgScore = scored.length
    ? Math.round((scored.reduce((s, r) => s + r.score, 0) / scored.length) * 10) / 10
    : null;

  // Language breakdown.
  const langMap = {};
  for (const r of rows) langMap[r.language] = (langMap[r.language] || 0) + 1;
  const languages = Object.entries(langMap)
    .map(([language, count]) => ({ language, count }))
    .sort((a, b) => b.count - a.count);

  // Score trend: last 20 scored reviews in order.
  const trend = scored.slice(-20).map((r, i) => ({
    index: i + 1,
    date: dayOf(r.created_at),
    score: r.score,
  }));

  res.json({
    totalReviews: rows.length,
    currentStreak: current,
    longestStreak: longest,
    avgScore,
    activeDays: days.length,
    languages,
    trend,
  });
});

export default router;
