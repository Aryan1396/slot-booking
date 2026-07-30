const Availability = require('../models/Availability');
const User = require('../models/User');
const { generateUniqueSlug } = require('../utils/generateBookingLink');

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function startOfDayUTC(dateInput) {
  const d = new Date(dateInput);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

// POST /api/availability
// Creates a single slot and returns it. The frontend is responsible for
// keeping its own running list from these responses (no list endpoint
// is consumed for that view by design).
async function createAvailability(req, res, next) {
  try {
    const { date, startTime, endTime, slotDuration } = req.body;

    if (toMinutes(startTime) >= toMinutes(endTime)) {
      return res.status(422).json({
        success: false,
        message: 'End time must be later than start time.',
      });
    }

    const day = startOfDayUTC(date);

    if (day.getTime() < startOfDayUTC(new Date()).getTime()) {
      return res.status(422).json({ success: false, message: 'You cannot set availability for a past date.' });
    }

    // Prevent overlapping ranges on the same day for this user.
    const sameDaySlots = await Availability.find({ user: req.user._id, date: day });
    const overlaps = sameDaySlots.some((slot) => {
      const existingStart = toMinutes(slot.startTime);
      const existingEnd = toMinutes(slot.endTime);
      return toMinutes(startTime) < existingEnd && toMinutes(endTime) > existingStart;
    });

    if (overlaps) {
      return res.status(409).json({
        success: false,
        message: 'This time range overlaps with an availability slot you already saved for that date.',
      });
    }

    const availability = await Availability.create({
      user: req.user._id,
      date: day,
      startTime,
      endTime,
      slotDuration: slotDuration || 30,
    });

    return res.status(201).json({ success: true, message: 'Availability saved.', data: { availability } });
  } catch (err) {
    return next(err);
  }
}

// GET /api/availability
// Not used by the Availability page's list UI (kept offline, per spec),
// but exposed for completeness / future use (e.g. editing tools).
async function listAvailability(req, res, next) {
  try {
    const slots = await Availability.find({ user: req.user._id }).sort({ date: 1, startTime: 1 });
    return res.status(200).json({ success: true, data: { availability: slots } });
  } catch (err) {
    return next(err);
  }
}

// DELETE /api/availability/:id
async function deleteAvailability(req, res, next) {
  try {
    const slot = await Availability.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!slot) {
      return res.status(404).json({ success: false, message: 'Availability slot not found.' });
    }
    return res.status(200).json({ success: true, message: 'Availability slot removed.' });
  } catch (err) {
    return next(err);
  }
}

// POST /api/availability/generate-link
async function generateLink(req, res, next) {
  try {
    const user = await User.findById(req.user._id);

    if (!user.bookingSlug) {
      user.bookingSlug = await generateUniqueSlug();
      await user.save();
    }

    const bookingPath = `/book/${user.bookingSlug}`;

    return res.status(200).json({
      success: true,
      message: 'Booking link ready.',
      data: { slug: user.bookingSlug, path: bookingPath },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { createAvailability, listAvailability, deleteAvailability, generateLink };
