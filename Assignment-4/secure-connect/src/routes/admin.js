const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const { activity } = require('../events/appEvents');

// Everything here is limited to the "admin" role (RBAC).
module.exports = (db) => {
  const router = express.Router();
  router.use(authenticate, authorize('admin'));

  router.get('/users', async (req, res, next) => {
    try {
      const users = await db.find('users');
      res.json({ count: users.length, users: users.map(({ passwordHash, ...safe }) => safe) });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/users/:id', async (req, res, next) => {
    try {
      if (req.params.id === req.user.id) return res.status(400).json({ error: 'You cannot delete yourself' });
      const removed = await db.remove('users', { id: req.params.id });
      if (!removed) return res.status(404).json({ error: 'User not found' });
      res.json({ message: 'User deleted' });
    } catch (err) {
      next(err);
    }
  });

  router.get('/notes', async (req, res, next) => {
    try {
      const notes = await db.find('notes', {}, { desc: true });
      res.json({ count: notes.length, notes });
    } catch (err) {
      next(err);
    }
  });

  // Recent events captured by the EventEmitter listeners
  router.get('/activity', (req, res) => {
    res.json({ count: activity.length, activity: [...activity].reverse() });
  });

  return router;
};
