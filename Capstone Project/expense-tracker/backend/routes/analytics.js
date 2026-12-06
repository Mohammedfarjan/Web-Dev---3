const router = require('express').Router();
const Transaction = require('../models/Transaction');
const { protect } = require('../middleware/auth');
const { currentMonth, monthRange } = require('../utils/dates');

router.use(protect);

router.get('/summary', async (req, res, next) => {
  try {
    const month = req.query.month || currentMonth();
    const { start, end } = monthRange(month);
    const user = req.user._id;

    const totals = await Transaction.aggregate([
      { $match: { user, date: { $gte: start, $lt: end } } },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]);
    const income = (totals.find((t) => t._id === 'income') || {}).total || 0;
    const expense = (totals.find((t) => t._id === 'expense') || {}).total || 0;

    const cats = await Transaction.aggregate([
      { $match: { user, type: 'expense', date: { $gte: start, $lt: end } } },
      { $group: { _id: '$category', total: { $sum: '$amount' } } },
      { $sort: { total: -1 } },
    ]);

    // pichhle 6 mahine ka trend
    const sixAgo = new Date(start);
    sixAgo.setUTCMonth(sixAgo.getUTCMonth() - 5);
    const trendRaw = await Transaction.aggregate([
      { $match: { user, date: { $gte: sixAgo, $lt: end } } },
      { $group: { _id: { m: { $dateToString: { format: '%Y-%m', date: '$date' } }, t: '$type' }, total: { $sum: '$amount' } } },
    ]);
    const trend = [];
    for (let i = 0; i < 6; i++) {
      const d = new Date(sixAgo);
      d.setUTCMonth(d.getUTCMonth() + i);
      const m = d.toISOString().slice(0, 7);
      const get = (t) => (trendRaw.find((x) => x._id.m === m && x._id.t === t) || {}).total || 0;
      trend.push({ month: m, income: get('income'), expense: get('expense') });
    }

    res.json({
      month,
      income,
      expense,
      balance: income - expense,
      categories: cats.map((c) => ({ name: c._id, value: c.total })),
      trend,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
