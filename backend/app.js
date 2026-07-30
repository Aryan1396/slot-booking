const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth.routes');
const availabilityRoutes = require('./routes/availability.routes');
const bookingRoutes = require('./routes/booking.routes');

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || '*',
  })
);
app.use(express.json());

app.get('/api/health', (req, res) => res.status(200).json({ success: true, message: 'OK' }));

app.use('/api/auth', authRoutes);
app.use('/api/availability', availabilityRoutes);
app.use('/api/booking', bookingRoutes);

// Unknown API route
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: 'Route not found.' });
});

// Centralized error handler. Any controller that calls next(err)
// (or throws inside an async handler wrapped by try/catch) lands here.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);

  if (err.name === 'ValidationError') {
    return res.status(422).json({ success: false, message: err.message });
  }

  if (err.code === 11000) {
    return res.status(409).json({ success: false, message: 'This record already exists.' });
  }

  return res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Something went wrong on the server.',
  });
});

module.exports = app;
