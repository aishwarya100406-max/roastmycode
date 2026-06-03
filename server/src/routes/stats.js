import { Router } from 'express';
import db from '../db.js';

const router = Router();

const totalReviews = db.prepare('SELECT COUNT(*) AS total FROM reviews');
const byLanguage = db.prepare(`
  SELECT language, COUNT(*) AS count
  FROM reviews
  GROUP BY language
  ORDER BY count DESC
`);

// GET /api/stats — public counters for the home page.
router.get('/stats', (req, res) => {
  res.json({
    total: totalReviews.get().total,
    languages: byLanguage.all(),
  });
});

export default router;
