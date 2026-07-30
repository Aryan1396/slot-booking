const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    availability: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Availability',
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    startTime: {
      type: String,
      required: true,
    },
    endTime: {
      type: String,
      required: true,
    },
    bookerName: {
      type: String,
      required: [true, 'Your name is required'],
      trim: true,
      maxlength: 100,
    },
    bookerEmail: {
      type: String,
      required: [true, 'Your email is required'],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  { timestamps: true }
);

// The core conflict-free guarantee: the same user cannot have two
// bookings that start at the same date + time. Combined with an
// application-level check, this makes double-booking impossible
// even under concurrent requests.
bookingSchema.index({ user: 1, date: 1, startTime: 1 }, { unique: true });

module.exports = mongoose.model('Booking', bookingSchema);
