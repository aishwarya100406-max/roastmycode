import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// DB file lives in server/ regardless of where the process is launched from.
const dbPath = path.join(__dirname, '..', 'roastmycode.db');
const schemaPath = path.join(__dirname, '..', 'schema.sql');

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Apply schema on startup (idempotent — uses IF NOT EXISTS).
const schema = fs.readFileSync(schemaPath, 'utf-8');
db.exec(schema);

// Lightweight migration for DBs created before the score/level/kind columns
// existed (SQLite has no "ADD COLUMN IF NOT EXISTS").
const reviewCols = new Set(
  db.prepare('PRAGMA table_info(reviews)').all().map((c) => c.name)
);
const addColumn = (name, ddl) => {
  if (!reviewCols.has(name)) db.exec(`ALTER TABLE reviews ADD COLUMN ${ddl}`);
};
addColumn('kind', "kind TEXT NOT NULL DEFAULT 'review'");
addColumn('level', "level TEXT NOT NULL DEFAULT 'balanced'");
addColumn('score', 'score INTEGER');

export default db;
