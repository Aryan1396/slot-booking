const mongoose = require('mongoose');

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/; // HH:mm, 24h

const availabilitySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // Stored as a UTC midnight timestamp representing the calendar day.
    date: {
      type: Date,
      required: [true, 'Date is required'],
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      match: [TIME_REGEX, 'Start time must be in HH:mm format'],
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      match: [TIME_REGEX, 'End time must be in HH:mm format'],
    },
    // Length of each bookable chip, in minutes.
    slotDuration: {
      type: Number,
      default: 30,
      min: 5,
      max: 240,
    },
  },
  { timestamps: true }
);

availabilitySchema.index({ user: 1, date: 1 });

module.exports = mongoose.model('Availability', availabilitySchema);
