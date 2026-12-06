const router = require('express').Router();
const { body } = require('express-validator');
const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { currentMonth, monthRange } = require('../utils/dates');

router.use(protect);

// Month ka budget + ab tak kitna kharch hua
router.get('/', async (req, res, next) => {
  try {
    const month = req.query.month || currentMonth();
    const { start, end } = monthRange(month);
    const budget = await Budget.findOne({ user: req.user._id, month });
    const agg = await Transaction.aggregate([
      { $match: { user: req.user._id, type: 'expense', date: { $gte: start, $lt: end } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    res.json({ month, amount: budget ? budget.amount : 0, spent: agg[0] ? agg[0].total : 0 });
  } catch (err) {
    next(err);
  }
});

// Create ya update (upsert)
router.put(
  '/',
  [
    body('month').matches(/^\d{4}-(0[1-9]|1[0-2])$/).withMessage('Month format YYYY-MM hona chahiye'),
    body('amount').isFloat({ min: 0 }).withMessage('Budget amount sahi daaliye'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const b = await Budget.findOneAndUpdate(
        { user: req.user._id, month: req.body.month },
        { amount: req.body.amount },
        { new: true, upsert: true, runValidators: true }
      );
      res.json(b);
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/', async (req, res, next) => {
  try {
    await Budget.findOneAndDelete({ user: req.user._id, month: req.query.month });
    res.json({ message: 'Budget hata diya' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
