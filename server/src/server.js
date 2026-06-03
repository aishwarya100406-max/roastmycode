import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

import authRoutes from './routes/auth.js';
import reviewRoutes from './routes/reviews.js';
import statsRoutes from './routes/stats.js';
import integrationRoutes from './routes/integrations.js';
import meRoutes from './routes/me.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api', reviewRoutes);
app.use('/api', statsRoutes);
app.use('/api', integrationRoutes);
app.use('/api', meRoutes);

// Serve the built React app in production (backend serves the frontend build).
const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  // SPA fallback: anything that isn't an API route returns index.html.
  app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

if (!process.env.GROQ_API_KEY) {
  console.warn('⚠️  GROQ_API_KEY is not set — review streaming will fail.');
}

app.listen(PORT, () => {
  console.log(`🔥 RoastMyCode API listening on http://localhost:${PORT}`);
});
