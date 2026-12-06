const router = require('express').Router();
const { body } = require('express-validator');
const Goal = require('../models/Goal');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');

router.use(protect);

const rules = [
  body('title').trim().notEmpty().withMessage('Goal ka naam likhiye'),
  body('targetAmount').isFloat({ gt: 0 }).withMessage('Target amount 0 se zyada ho'),
  body('savedAmount').optional().isFloat({ min: 0 }).withMessage('Saved amount galat hai'),
  body('deadline').optional({ checkFalsy: true }).isISO8601().withMessage('Deadline date sahi nahi hai'),
];

router.get('/', async (req, res, next) => {
  try {
    res.json(await Goal.find({ user: req.user._id }).sort({ createdAt: -1 }));
  } catch (err) {
    next(err);
  }
});

router.post('/', rules, validate, async (req, res, next) => {
  try {
    const { title, targetAmount, savedAmount, deadline } = req.body;
    res.status(201).json(await Goal.create({ user: req.user._id, title, targetAmount, savedAmount, deadline: deadline || undefined }));
  } catch (err) {
    next(err);
  }
});

router.put('/:id', rules, validate, async (req, res, next) => {
  try {
    const { title, targetAmount, savedAmount, deadline } = req.body;
    const g = await Goal.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { title, targetAmount, savedAmount, deadline: deadline || undefined },
      { new: true, runValidators: true }
    );
    if (!g) return res.status(404).json({ message: 'Goal nahi mila' });
    res.json(g);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const g = await Goal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!g) return res.status(404).json({ message: 'Goal nahi mila' });
    res.json({ message: 'Goal delete ho gaya' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
