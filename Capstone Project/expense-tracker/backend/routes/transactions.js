const router = require('express').Router();
const { body } = require('express-validator');
const Transaction = require('../models/Transaction');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');

router.use(protect);

const rules = [
  body('type').isIn(['income', 'expense']).withMessage('Type income ya expense hona chahiye'),
  body('amount').isFloat({ gt: 0 }).withMessage('Amount 0 se zyada hona chahiye'),
  body('category').trim().notEmpty().withMessage('Category chuniye'),
  body('date').optional().isISO8601().withMessage('Date sahi nahi hai'),
  body('description').optional().isLength({ max: 200 }).withMessage('Description 200 character se chhota ho'),
];

// READ (list + search + filter + pagination)
router.get('/', async (req, res, next) => {
  try {
    const { type, category, search, from, to, page = 1, limit = 10 } = req.query;
    const q = { user: req.user._id };
    if (type) q.type = type;
    if (category) q.category = category;
    if (search) q.description = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    if (from || to) {
      q.date = {};
      if (from) q.date.$gte = new Date(from);
      if (to) q.date.$lte = new Date(to);
    }
    const p = Math.max(parseInt(page), 1);
    const l = Math.min(Math.max(parseInt(limit), 1), 100);
    const [data, total] = await Promise.all([
      Transaction.find(q).sort({ date: -1, createdAt: -1 }).skip((p - 1) * l).limit(l),
      Transaction.countDocuments(q),
    ]);
    res.json({ data, total, page: p, pages: Math.ceil(total / l) });
  } catch (err) {
    next(err);
  }
});

// EXTRA FEATURE: CSV report download (":id" se pehle rakhna zaroori hai)
router.get('/export', async (req, res, next) => {
  try {
    const items = await Transaction.find({ user: req.user._id }).sort({ date: -1 });
    const rows = items.map((t) =>
      [t.date.toISOString().slice(0, 10), t.type, t.category, t.amount, `"${(t.description || '').replace(/"/g, '""')}"`].join(',')
    );
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=transactions.csv');
    res.send(['Date,Type,Category,Amount,Description', ...rows].join('\n'));
  } catch (err) {
    next(err);
  }
});

// CREATE
router.post('/', rules, validate, async (req, res, next) => {
  try {
    const { type, amount, category, description, date } = req.body;
    const t = await Transaction.create({ user: req.user._id, type, amount, category, description, date });
    res.status(201).json(t);
  } catch (err) {
    next(err);
  }
});

// UPDATE
router.put('/:id', rules, validate, async (req, res, next) => {
  try {
    const { type, amount, category, description, date } = req.body;
    const t = await Transaction.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { type, amount, category, description, date },
      { new: true, runValidators: true }
    );
    if (!t) return res.status(404).json({ message: 'Transaction nahi mili' });
    res.json(t);
  } catch (err) {
    next(err);
  }
});

// DELETE
router.delete('/:id', async (req, res, next) => {
  try {
    const t = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!t) return res.status(404).json({ message: 'Transaction nahi mili' });
    res.json({ message: 'Delete ho gayi' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
