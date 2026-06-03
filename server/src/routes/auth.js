import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { signToken } from '../auth.js';

const router = Router();

const insertUser = db.prepare(
  'INSERT INTO users (email, password_hash) VALUES (?, ?)'
);
const findByEmail = db.prepare('SELECT * FROM users WHERE email = ?');

function publicUser(user) {
  return { id: user.id, email: user.email };
}

router.post('/signup', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'A valid email is required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  if (findByEmail.get(email)) {
    return res.status(409).json({ error: 'That email is already registered' });
  }

  const hash = bcrypt.hashSync(password, 10);
  const info = insertUser.run(email, hash);
  const user = { id: info.lastInsertRowid, email };

  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

router.post('/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  const user = findByEmail.get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  res.json({ token: signToken(user), user: publicUser(user) });
});

export default router;
