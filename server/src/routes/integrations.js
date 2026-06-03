import { Router } from 'express';
import { nanoid } from 'nanoid';
import { optionalAuth } from '../auth.js';
import { streamPrReview, streamCompare, streamChat, LEVELS } from '../groq.js';
import { fetchFileSource, fetchPrDiff } from '../github.js';
import { pipeStream } from '../stream.js';
import { saveReview } from './reviews.js';

const router = Router();

const LANGUAGES = ['Python', 'JavaScript', 'Java', 'C++', 'TypeScript', 'Go'];
const pickLevel = (l) => (LEVELS.includes(l) ? l : 'balanced');

// POST /api/fetch-source — import code from a GitHub file URL (no streaming).
router.post('/fetch-source', async (req, res) => {
  try {
    const result = await fetchFileSource(String(req.body.url || ''));
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * POST /api/pr-review — fetch a public GitHub PR diff and stream a review.
 * Saved to history (kind = 'pr') for logged-in users.
 */
router.post('/pr-review', optionalAuth, async (req, res) => {
  const level = pickLevel(req.body.level);
  let pr;
  try {
    pr = await fetchPrDiff(String(req.body.url || ''));
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  const shareId = nanoid(10);
  res.setHeader('X-Pr-Title', encodeURIComponent(pr.title));
  await pipeStream(res, {
    headers: { 'X-Share-Id': shareId, 'X-Pr-Title': encodeURIComponent(pr.title) },
    makeStream: () => streamPrReview({ ...pr, level }),
    onComplete: (full) =>
      saveReview({
        shareId,
        userId: req.user?.id,
        kind: 'pr',
        code: pr.diff,
        language: 'GitHub PR',
        context: `${pr.repo} #${pr.number} — ${pr.title}`,
        level,
        review: full,
      }),
  });
});

// POST /api/compare — head-to-head comparison of two snippets (ephemeral).
router.post('/compare', async (req, res) => {
  const codeA = String(req.body.codeA || '');
  const codeB = String(req.body.codeB || '');
  const language = String(req.body.language || '');
  const context = req.body.context ? String(req.body.context) : null;
  const level = pickLevel(req.body.level);

  if (!codeA.trim() || !codeB.trim()) {
    return res.status(400).json({ error: 'Both snippets are required' });
  }
  if (!LANGUAGES.includes(language)) {
    return res.status(400).json({ error: 'Unsupported language' });
  }

  await pipeStream(res, {
    makeStream: () => streamCompare({ codeA, codeB, language, context, level }),
  });
});

// POST /api/chat — follow-up Q&A about a review (ephemeral, client holds history).
router.post('/chat', async (req, res) => {
  const code = String(req.body.code || '');
  const language = String(req.body.language || '');
  const review = String(req.body.review || '');
  const messages = Array.isArray(req.body.messages) ? req.body.messages : [];

  if (!messages.length) return res.status(400).json({ error: 'No question provided' });

  // Keep only role/content and cap history to recent turns.
  const safe = messages
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && m.content)
    .slice(-12)
    .map((m) => ({ role: m.role, content: String(m.content).slice(0, 4000) }));

  await pipeStream(res, {
    makeStream: () => streamChat({ code, language, review, messages: safe }),
  });
});

export default router;
