import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'dev_insecure_secret';
const TOKEN_TTL = '7d';

export function signToken(user) {
  return jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, {
    expiresIn: TOKEN_TTL,
  });
}

function readToken(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

// Hard auth — 401s if no valid token.
export function requireAuth(req, res, next) {
  const user = readToken(req);
  if (!user) return res.status(401).json({ error: 'Authentication required' });
  req.user = user;
  next();
}

// Soft auth — attaches req.user if a token is present, otherwise continues
// as a guest. Used by the review endpoint so guests can roast too.
export function optionalAuth(req, res, next) {
  req.user = readToken(req) || null;
  next();
}
