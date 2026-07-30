const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { getPublicAvailability, getSlotsForDate, createBooking, getMyBookings } = require('../controllers/booking.controller');

const router = express.Router();

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

// Placed before "/:slug" so it isn't swallowed by the public slug lookup.
router.get('/host/mine', protect, getMyBookings);

router.get('/:slug', getPublicAvailability);
router.get('/:slug/slots', getSlotsForDate);

router.post(
  '/:slug',
  [
    body('date').isISO8601().withMessage('A valid date is required'),
    body('startTime').matches(TIME_REGEX).withMessage('A valid start time is required'),
    body('endTime').matches(TIME_REGEX).withMessage('A valid end time is required'),
    body('name').trim().notEmpty().withMessage('Your name is required').isLength({ max: 100 }),
    body('email').trim().isEmail().withMessage('A valid email is required').normalizeEmail(),
    body('notes').optional({ checkFalsy: true }).trim().isLength({ max: 500 }),
  ],
  validate,
  createBooking
);

module.exports = router;
