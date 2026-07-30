# Slotline — lightweight scheduling system

A minimal Calendly-style app: users define availability, generate a public
booking link, and visitors book conflict-free time slots.

## Stack

- **Backend:** Node.js, Express, MongoDB (Mongoose), JWT auth, express-validator
- **Frontend:** React (Vite), React Router, Tailwind CSS, Axios

## Project layout

```
backend/
  config/db.js                  Mongo connection
  models/                       User, Availability, Booking schemas
  middleware/                   auth (JWT), validate (express-validator)
  controllers/                  auth, availability, booking logic
  routes/                       route definitions + validation rules
  utils/generateBookingLink.js  unique slug generator
  app.js / server.js

frontend/
  src/components/               Calendar, TimeSlots, Navbar
  src/pages/                    Login, Dashboard, Availability, Booking, NotFound
  src/services/api.js           Axios client + endpoint helpers
  src/context/AuthContext.jsx   session state (JWT in localStorage)
  src/hooks/useAvailability.js  offline slot list + link generation
  src/App.jsx                   routes
```

## Setup

### 1. Backend

```bash
cd backend
cp .env.example .env      # set MONGO_URI and JWT_SECRET
npm install
npm run dev                # starts on http://localhost:5000
```

Requires a MongoDB instance (local `mongod` or a hosted URI, e.g. MongoDB Atlas).

### 2. Frontend

```bash
cd frontend
cp .env.example .env      # points at the backend API
npm install
npm run dev                # starts on http://localhost:5173
```

## How the pieces fit together

**Authentication.** Register/login return a JWT, stored in `localStorage` and
attached to every request via an Axios interceptor. `AuthContext` restores
the session on load with `GET /api/auth/me`.

**Availability ("offline" list, by design).** The Availability page never
fetches a list to render — each `POST /api/availability` response is pushed
into React state (`useAvailability` hook). Refreshing the page clears that
in-memory list, but every slot is already persisted in MongoDB. `GET
/api/availability` still exists on the API for future tooling, it's just not
used to populate this view.

**Generating a link.** `POST /api/availability/generate-link` lazily creates
a short, collision-checked slug on the user document (`nanoid(8)`) and
returns `/book/:slug`. Calling it again is idempotent — it returns the same
slug once one exists.

**Public booking page.** `GET /api/booking/:slug` 404s immediately for any
slug that was never generated (no user found = no page). Once a date is
picked, `GET /api/booking/:slug/slots?date=...` expands the host's saved
windows into fixed-length chips and removes any that already have a
matching booking — so a booked 10:30–11:00 slot simply never appears again
for that link, while it stays open on every other host's link.

**Conflict-free booking.** `POST /api/booking/:slug`:
1. Re-validates the requested time against the host's saved availability
   windows server-side (never trusts the client-computed chip alone).
2. Relies on a unique compound index (`user + date + startTime`) on the
   `Booking` collection, so even two simultaneous requests for the same
   slot can't both succeed — the second gets a clear 409 conflict.

**Validation.** Both layers check: required fields, email format, time
format (`HH:mm`), end-after-start, no past dates, no overlapping
availability windows, and (server-side) no double bookings.
