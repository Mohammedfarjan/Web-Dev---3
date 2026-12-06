const router = require('express').Router();
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const Goal = require('../models/Goal');
const { protect, adminOnly } = require('../middleware/auth');

router.use(protect, adminOnly);

router.get('/users', async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    const counts = await Transaction.aggregate([{ $group: { _id: '$user', n: { $sum: 1 } } }]);
    res.json(
      users.map((u) => ({
        id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        createdAt: u.createdAt,
        transactions: (counts.find((c) => String(c._id) === String(u._id)) || {}).n || 0,
      }))
    );
  } catch (err) {
    next(err);
  }
});

router.delete('/users/:id', async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) return res.status(400).json({ message: 'Khud ko delete nahi kar sakte' });
    const u = await User.findByIdAndDelete(req.params.id);
    if (!u) return res.status(404).json({ message: 'User nahi mila' });
    await Promise.all([
      Transaction.deleteMany({ user: u._id }),
      Budget.deleteMany({ user: u._id }),
      Goal.deleteMany({ user: u._id }),
    ]);
    res.json({ message: 'User aur uska data delete ho gaya' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
