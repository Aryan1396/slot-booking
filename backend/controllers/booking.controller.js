const User = require('../models/User');
const Availability = require('../models/Availability');
const Booking = require('../models/Booking');

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function toHHMM(totalMinutes) {
  const h = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const m = String(totalMinutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

function startOfDayUTC(dateInput) {
  const d = new Date(dateInput);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function isSameDay(a, b) {
  return startOfDayUTC(a).getTime() === startOfDayUTC(b).getTime();
}

// Minutes-since-midnight (UTC) for "now", used to hide/reject slots that
// have already started when the requested day is today. This is an
// approximation (the server doesn't know the visitor's timezone), but it
// closes the gap where any time on "today" — including ones already
// past — could otherwise be booked.
function nowMinutesUTC() {
  const now = new Date();
  return now.getUTCHours() * 60 + now.getUTCMinutes();
}

/**
 * Looks up a user by their public booking slug. Shared by every public
 * booking endpoint so an unknown/invalid slug behaves identically
 * (404) everywhere.
 */
async function findUserBySlugOr404(slug, res) {
  const user = await User.findOne({ bookingSlug: slug });
  if (!user) {
    res.status(404).json({ success: false, message: 'This booking link does not exist or is no longer active.' });
    return null;
  }
  return user;
}

// GET /api/booking/:slug
// Returns the host's display name and the distinct future dates that
// have at least one availability window defined.
async function getPublicAvailability(req, res, next) {
  try {
    const user = await findUserBySlugOr404(req.params.slug, res);
    if (!user) return null;

    const today = startOfDayUTC(new Date());
    const slots = await Availability.find({ user: user._id, date: { $gte: today } }).sort({ date: 1 });

    const dates = [...new Set(slots.map((s) => startOfDayUTC(s.date).toISOString().slice(0, 10)))];

    return res.status(200).json({
      success: true,
      data: {
        host: { name: user.name },
        availableDates: dates,
      },
    });
  } catch (err) {
    return next(err);
  }
}

// GET /api/booking/:slug/slots?date=YYYY-MM-DD
// Expands the host's availability windows for that date into bookable
// chips, then removes any that are already booked.
async function getSlotsForDate(req, res, next) {
  try {
    const user = await findUserBySlugOr404(req.params.slug, res);
    if (!user) return null;

    const { date } = req.query;
    if (!date || Number.isNaN(new Date(date).getTime())) {
      return res.status(422).json({ success: false, message: 'A valid date query parameter is required.' });
    }

    const day = startOfDayUTC(date);

    const ranges = await Availability.find({ user: user._id, date: day });
    if (ranges.length === 0) {
      return res.status(200).json({ success: true, data: { date: day.toISOString().slice(0, 10), slots: [] } });
    }

    const existingBookings = await Booking.find({ user: user._id, date: day });
    const bookedStarts = new Set(existingBookings.map((b) => b.startTime));

    const isToday = isSameDay(day, new Date());
    const cutoff = isToday ? nowMinutesUTC() : -1;

    const chips = [];
    ranges.forEach((range) => {
      const duration = range.slotDuration || 30;
      let cursor = toMinutes(range.startTime);
      const end = toMinutes(range.endTime);

      while (cursor + duration <= end) {
        const startTime = toHHMM(cursor);
        const endTime = toHHMM(cursor + duration);
        const alreadyPassed = cursor <= cutoff;
        if (!bookedStarts.has(startTime) && !alreadyPassed) {
          chips.push({ startTime, endTime });
        }
        cursor += duration;
      }
    });

    chips.sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));

    return res.status(200).json({
      success: true,
      data: { date: day.toISOString().slice(0, 10), slots: chips },
    });
  } catch (err) {
    return next(err);
  }
}

// POST /api/booking/:slug
async function createBooking(req, res, next) {
  try {
    const user = await findUserBySlugOr404(req.params.slug, res);
    if (!user) return null;

    const { date, startTime, endTime, name, email, notes } = req.body;
    const day = startOfDayUTC(date);

    if (day.getTime() < startOfDayUTC(new Date()).getTime()) {
      return res.status(422).json({ success: false, message: 'You cannot book a time in the past.' });
    }

    if (isSameDay(day, new Date()) && toMinutes(startTime) <= nowMinutesUTC()) {
      return res.status(422).json({ success: false, message: 'That time has already passed today.' });
    }

    // Re-validate the slot against the host's availability windows on
    // the server, never trusting the client-computed chip alone.
    const ranges = await Availability.find({ user: user._id, date: day });
    const matchingRange = ranges.find((range) => {
      const duration = range.slotDuration || 30;
      const withinWindow = toMinutes(startTime) >= toMinutes(range.startTime) && toMinutes(endTime) <= toMinutes(range.endTime);
      const validLength = toMinutes(endTime) - toMinutes(startTime) === duration;
      const alignedToGrid = (toMinutes(startTime) - toMinutes(range.startTime)) % duration === 0;
      return withinWindow && validLength && alignedToGrid;
    });

    if (!matchingRange) {
      return res.status(422).json({
        success: false,
        message: 'That time slot is not available. Please choose another.',
      });
    }

    let booking;
    try {
      booking = await Booking.create({
        user: user._id,
        availability: matchingRange._id,
        date: day,
        startTime,
        endTime,
        bookerName: name,
        bookerEmail: email,
        notes,
      });
    } catch (err) {
      // Unique index (user + date + startTime) guards against a race
      // where two people book the same slot at the same instant.
      if (err.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'This slot was just booked by someone else. Please pick another time.',
        });
      }
      throw err;
    }

    return res.status(201).json({
      success: true,
      message: 'Your booking is confirmed.',
      data: { booking },
    });
  } catch (err) {
    return next(err);
  }
}

// GET /api/booking/host/mine (protected)
// Lets a logged-in host see who has booked time with them.
async function getMyBookings(req, res, next) {
  try {
    const today = startOfDayUTC(new Date());
    const bookings = await Booking.find({ user: req.user._id, date: { $gte: today } }).sort({ date: 1, startTime: 1 });

    return res.status(200).json({ success: true, data: { bookings } });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getPublicAvailability, getSlotsForDate, createBooking, getMyBookings };
