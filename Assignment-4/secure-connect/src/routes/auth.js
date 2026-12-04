const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const cfg = require('../config/env');
const { authenticate, revoke } = require('../middleware/auth');
const { bus, lockRemainingMs } = require('../events/appEvents');
const { clean, validateSignup } = require('../utils/validate');

// Valid-looking bcrypt hash used to burn the same time when the email does not exist.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', cfg.bcryptRounds);

module.exports = (db) => {
  const router = express.Router();

  const publicUser = (u) => ({ id: u.id, username: u.username, email: u.email, role: u.role });

  const issueToken = (u) =>
    jwt.sign({ id: u.id, username: u.username, role: u.role }, cfg.jwtSecret, {
      expiresIn: cfg.jwtExpiresIn,
      jwtid: crypto.randomUUID(),
    });

  // POST /api/auth/signup
  router.post('/signup', async (req, res, next) => {
    try {
      const errors = validateSignup(req.body);
      if (errors.length) return res.status(400).json({ errors });

      const username = clean(req.body.username);
      const email = clean(req.body.email).toLowerCase();

      if ((await db.findOne('users', { email })) || (await db.findOne('users', { username }))) {
        return res.status(409).json({ error: 'Username or email already registered' });
      }

      // Only someone who knows ADMIN_SIGNUP_KEY can create an admin account.
      const wantsAdmin = cfg.adminSignupKey && req.body.adminKey === cfg.adminSignupKey;
      const role = wantsAdmin ? 'admin' : 'user';

      const passwordHash = await bcrypt.hash(req.body.password, cfg.bcryptRounds);
      const user = await db.insert('users', { username, email, passwordHash, role });

      bus.emit('user:signup', user);
      res.status(201).json({ message: 'Signup successful', user: publicUser(user) });
    } catch (err) {
      if (err && err.code === 11000) return res.status(409).json({ error: 'Username or email already registered' });
      next(err);
    }
  });

  // POST /api/auth/login
  router.post('/login', async (req, res, next) => {
    try {
      const email = clean(req.body && req.body.email).toLowerCase();
      const password = req.body && req.body.password;
      if (!email || typeof password !== 'string') {
        return res.status(400).json({ error: 'email and password are required' });
      }

      const wait = lockRemainingMs(email);
      if (wait) {
        return res.status(429).json({ error: `Too many failed attempts. Try again in ${Math.ceil(wait / 60000)} minute(s).` });
      }

      const user = await db.findOne('users', { email });
      // Compare even when the user does not exist, so response time does not reveal valid emails.
      const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);

      if (!user || !ok) {
        bus.emit('user:login_failed', { email });
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      bus.emit('user:login', user);
      res.json({ message: 'Login successful', token: issueToken(user), expiresIn: cfg.jwtExpiresIn, user: publicUser(user) });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/auth/me  (protected)
  router.get('/me', authenticate, async (req, res, next) => {
    try {
      const user = await db.findOne('users', { id: req.user.id });
      if (!user) return res.status(404).json({ error: 'User no longer exists' });
      res.json({ user: publicUser(user) });
    } catch (err) {
      next(err);
    }
  });

  // POST /api/auth/logout  (protected) - revokes the current token
  router.post('/logout', authenticate, (req, res) => {
    revoke(req.user);
    bus.emit('user:logout', req.user);
    res.json({ message: 'Logged out. Token revoked.' });
  });

  return router;
};
