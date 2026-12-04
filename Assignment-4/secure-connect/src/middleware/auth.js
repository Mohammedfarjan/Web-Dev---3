const jwt = require('jsonwebtoken');
const cfg = require('../config/env');

// Tokens that were logged out are remembered until they would have expired anyway.
const revoked = new Map(); // jti -> exp (seconds)
setInterval(() => {
  const now = Date.now() / 1000;
  for (const [jti, exp] of revoked) if (exp < now) revoked.delete(jti);
}, 10 * 60 * 1000).unref();

function revoke(payload) {
  revoked.set(payload.jti, payload.exp);
}

// Returns the decoded payload or throws. Used by both Express and Socket.IO.
function verifyToken(token) {
  const payload = jwt.verify(token, cfg.jwtSecret);
  if (revoked.has(payload.jti)) throw new Error('token revoked');
  return payload;
}

// Express middleware: requires "Authorization: Bearer <token>"
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Access denied. Send "Authorization: Bearer <token>".' });
  }
  try {
    req.user = verifyToken(token);
    next();
  } catch (err) {
    const expired = err.name === 'TokenExpiredError';
    res.status(401).json({ error: expired ? 'Token expired. Please log in again.' : 'Invalid or revoked token.' });
  }
}

// RBAC: authorize('admin') or authorize('admin', 'moderator')
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ error: `Forbidden. Requires role: ${roles.join(' or ')}.` });
  }
  next();
};

module.exports = { authenticate, authorize, verifyToken, revoke };
