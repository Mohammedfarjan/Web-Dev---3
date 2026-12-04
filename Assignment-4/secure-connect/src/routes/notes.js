const express = require('express');
const { authenticate } = require('../middleware/auth');
const { bus } = require('../events/appEvents');
const { clean, validateNote } = require('../utils/validate');

module.exports = (db) => {
  const router = express.Router();
  router.use(authenticate); // every notes route is protected

  // Loads the note and checks ownership (admins may access any note).
  async function loadOwned(req, res) {
    const note = await db.findOne('notes', { id: req.params.id });
    if (!note) {
      res.status(404).json({ error: 'Note not found' });
      return null;
    }
    if (note.ownerId !== req.user.id && req.user.role !== 'admin') {
      res.status(403).json({ error: 'You can only access your own notes' });
      return null;
    }
    return note;
  }

  // CREATE
  router.post('/', async (req, res, next) => {
    try {
      const errors = validateNote(req.body);
      if (errors.length) return res.status(400).json({ errors });
      const note = await db.insert('notes', {
        ownerId: req.user.id,
        title: clean(req.body.title),
        content: req.body.content,
      });
      bus.emit('note:created', note);
      res.status(201).json({ note });
    } catch (err) {
      next(err);
    }
  });

  // READ (list - only my notes)
  router.get('/', async (req, res, next) => {
    try {
      const notes = await db.find('notes', { ownerId: req.user.id }, { desc: true });
      res.json({ count: notes.length, notes });
    } catch (err) {
      next(err);
    }
  });

  // READ (one)
  router.get('/:id', async (req, res, next) => {
    try {
      const note = await loadOwned(req, res);
      if (note) res.json({ note });
    } catch (err) {
      next(err);
    }
  });

  // UPDATE
  router.put('/:id', async (req, res, next) => {
    try {
      const body = req.body || {};
      if (body.title === undefined && body.content === undefined) {
        return res.status(400).json({ error: 'Send title and/or content to update' });
      }
      const errors = validateNote(body, true);
      if (errors.length) return res.status(400).json({ errors });
      const existing = await loadOwned(req, res);
      if (!existing) return;
      const patch = {};
      if (body.title !== undefined) patch.title = clean(body.title);
      if (body.content !== undefined) patch.content = body.content;
      const note = await db.update('notes', { id: existing.id }, patch);
      bus.emit('note:updated', note);
      res.json({ note });
    } catch (err) {
      next(err);
    }
  });

  // DELETE
  router.delete('/:id', async (req, res, next) => {
    try {
      const existing = await loadOwned(req, res);
      if (!existing) return;
      await db.remove('notes', { id: existing.id });
      bus.emit('note:deleted', existing);
      res.json({ message: 'Note deleted' });
    } catch (err) {
      next(err);
    }
  });

  return router;
};
