const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  createAvailability,
  listAvailability,
  deleteAvailability,
  generateLink,
} = require('../controllers/availability.controller');

const router = express.Router();

router.use(protect);

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

router.post(
  '/',
  [
    body('date').isISO8601().withMessage('A valid date is required'),
    body('startTime').matches(TIME_REGEX).withMessage('Start time must be in HH:mm format'),
    body('endTime').matches(TIME_REGEX).withMessage('End time must be in HH:mm format'),
    body('slotDuration').optional().isInt({ min: 5, max: 240 }).withMessage('Slot duration must be between 5 and 240 minutes'),
  ],
  validate,
  createAvailability
);

router.get('/', listAvailability);
router.delete('/:id', deleteAvailability);
router.post('/generate-link', generateLink);

module.exports = router;
