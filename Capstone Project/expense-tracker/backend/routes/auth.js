const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const User = require('../models/User');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const payload = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Naam likhna zaroori hai'),
    body('email').isEmail().withMessage('Sahi email daaliye'),
    body('password').isLength({ min: 6 }).withMessage('Password kam se kam 6 character ka ho'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { name, email, password } = req.body;
      if (await User.findOne({ email })) return res.status(400).json({ message: 'Email pehle se registered hai' });
      const hashed = await bcrypt.hash(password, 10);
      // Pehla registered user admin ban jata hai (demo/viva ke liye aasan)
      const isFirst = (await User.countDocuments()) === 0;
      const user = await User.create({ name, email, password: hashed, role: isFirst ? 'admin' : 'user' });
      res.status(201).json({ token: sign(user._id), user: payload(user) });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/login',
  [body('email').isEmail().withMessage('Sahi email daaliye'), body('password').notEmpty().withMessage('Password daaliye')],
  validate,
  async (req, res, next) => {
    try {
      const user = await User.findOne({ email: req.body.email }).select('+password');
      if (!user || !(await bcrypt.compare(req.body.password, user.password))) {
        return res.status(400).json({ message: 'Email ya password galat hai' });
      }
      res.json({ token: sign(user._id), user: payload(user) });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/me', protect, (req, res) => res.json({ user: payload(req.user) }));

module.exports = router;
