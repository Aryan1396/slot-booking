const { nanoid } = require('nanoid');
const User = require('../models/User');

/**
 * Builds a short, URL-safe, collision-checked slug and returns the full
 * public booking path for it. Retries a handful of times in the
 * (extremely unlikely) event of a collision.
 */
async function generateUniqueSlug() {
  const MAX_ATTEMPTS = 5;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const candidate = nanoid(8); // e.g. "V1StGXR8"
    // eslint-disable-next-line no-await-in-loop
    const existing = await User.findOne({ bookingSlug: candidate });
    if (!existing) return candidate;
  }

  throw new Error('Could not generate a unique booking link. Please try again.');
}

module.exports = { generateUniqueSlug };
