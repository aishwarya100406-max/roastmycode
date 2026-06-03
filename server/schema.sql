-- RoastMyCode database schema

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reviews (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  share_id    TEXT UNIQUE NOT NULL,
  user_id     INTEGER,
  kind        TEXT NOT NULL DEFAULT 'review',  -- 'review' | 'pr'
  code        TEXT NOT NULL,
  language    TEXT NOT NULL,
  context     TEXT,
  level       TEXT NOT NULL DEFAULT 'balanced', -- 'gentle' | 'balanced' | 'brutal'
  score       INTEGER,                          -- 0-10 quality score, nullable
  review      TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_reviews_user  ON reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_share ON reviews(share_id);
CREATE INDEX IF NOT EXISTS idx_reviews_lang  ON reviews(language);
