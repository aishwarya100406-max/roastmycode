import { Router } from 'express';
import { nanoid } from 'nanoid';
import db from '../db.js';
import { requireAuth, optionalAuth } from '../auth.js';
import { streamReview, extractScore, LEVELS } from '../groq.js';
import { pipeStream } from '../stream.js';

const router = Router();

const LANGUAGES = ['Python', 'JavaScript', 'Java', 'C++', 'TypeScript', 'Go'];

const insertReview = db.prepare(`
  INSERT INTO reviews (share_id, user_id, kind, code, language, context, level, score, review)
  VALUES (@share_id, @user_id, @kind, @code, @language, @context, @level, @score, @review)
`);
const listByUser = db.prepare(`
  SELECT id, share_id, kind, language, context, level, score, created_at,
         substr(code, 1, 280)   AS code_preview,
         substr(review, 1, 280) AS review_preview
  FROM reviews WHERE user_id = ? ORDER BY created_at DESC
`);
const getById = db.prepare('SELECT * FROM reviews WHERE id = ?');
const getByShare = db.prepare('SELECT * FROM reviews WHERE share_id = ?');
const deleteOwned = db.prepare('DELETE FROM reviews WHERE id = ? AND user_id = ?');

// Shared persistence helper used by review + PR-review endpoints.
export function saveReview({ shareId, userId, kind, code, language, context, level, review }) {
  if (!review.trim()) return; // don't persist failed/empty streams
  insertReview.run({
    share_id: shareId,
    user_id: userId ?? null,
    kind,
    code,
    language,
    context: context ?? null,
    level,
    score: extractScore(review),
    review,
  });
}

/**
 * POST /api/review — streams the AI review (text/plain). Soft auth: logged-in
 * users get the review saved to history. The new share_id is returned on the
 * X-Share-Id response header.
 */
router.post('/review', optionalAuth, async (req, res) => {
  const code = String(req.body.code || '');
  const language = String(req.body.language || '');
  const context = req.body.context ? String(req.body.context) : null;
  const level = LEVELS.includes(req.body.level) ? req.body.level : 'balanced';

  if (!code.trim()) return res.status(400).json({ error: 'Code is required' });
  if (!LANGUAGES.includes(language)) {
    return res.status(400).json({ error: 'Unsupported language' });
  }

  const shareId = nanoid(10);
  await pipeStream(res, {
    headers: { 'X-Share-Id': shareId },
    makeStream: () => streamReview({ code, language, context, level }),
    onComplete: (full) =>
      saveReview({
        shareId,
        userId: req.user?.id,
        kind: 'review',
        code,
        language,
        context,
        level,
        review: full,
      }),
  });
});

// GET /api/reviews — current user's history.
router.get('/reviews', requireAuth, (req, res) => {
  res.json(listByUser.all(req.user.id));
});

// GET /api/reviews/:id — full review owned by the current user.
router.get('/reviews/:id', requireAuth, (req, res) => {
  const review = getById.get(Number(req.params.id));
  if (!review || review.user_id !== req.user.id) {
    return res.status(404).json({ error: 'Review not found' });
  }
  res.json(review);
});

// DELETE /api/reviews/:id — remove one of the user's reviews.
router.delete('/reviews/:id', requireAuth, (req, res) => {
  const info = deleteOwned.run(Number(req.params.id), req.user.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Review not found' });
  res.json({ ok: true });
});

// GET /api/review/:shareId — PUBLIC, no auth.
router.get('/review/:shareId', (req, res) => {
  const review = getByShare.get(req.params.shareId);
  if (!review) return res.status(404).json({ error: 'Review not found' });
  res.json({
    share_id: review.share_id,
    kind: review.kind,
    code: review.code,
    language: review.language,
    context: review.context,
    level: review.level,
    score: review.score,
    review: review.review,
    created_at: review.created_at,
  });
});

export default router;
