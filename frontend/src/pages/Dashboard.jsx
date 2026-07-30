import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { bookingApi } from '../services/api';

function formatDateLabel(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

export default function Dashboard() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);

  const publicUrl = user?.bookingSlug ? `${window.location.origin}/book/${user.bookingSlug}` : null;

  useEffect(() => {
    bookingApi
      .mine()
      .then((res) => setBookings(res.data.data.bookings))
      .catch(() => setBookings([]))
      .finally(() => setLoadingBookings(false));
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-2xl font-semibold">Welcome, {user?.name?.split(' ')[0]}</h1>
      <p className="mt-2 text-sm text-muted">
        Manage the times you're open to meet, and share one link that lets anyone book a slot that works.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link
          to="/availability"
          className="card group transition hover:border-field-400"
        >
          <span className="text-xs font-semibold uppercase tracking-wide text-field-600">Step 1</span>
          <h2 className="mt-1 text-lg font-semibold">Set your availability</h2>
          <p className="mt-1.5 text-sm text-muted">
            Pick dates and time windows you're free, and generate your public booking link.
          </p>
          <span className="mt-4 inline-block text-sm font-semibold text-field-600 group-hover:underline">
            Open availability →
          </span>
        </Link>

        <div className="card">
          <span className="text-xs font-semibold uppercase tracking-wide text-field-600">Step 2</span>
          <h2 className="mt-1 text-lg font-semibold">Your booking link</h2>
          {publicUrl ? (
            <p className="mt-1.5 break-all font-mono text-sm text-ink">{publicUrl}</p>
          ) : (
            <p className="mt-1.5 text-sm text-muted">
              You haven't generated a link yet. Head to the Availability page to create one.
            </p>
          )}
        </div>
      </div>

      <div className="mt-8">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">Upcoming bookings</h2>

        {loadingBookings ? (
          <div className="space-y-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl2 bg-line/40" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="rounded-xl2 border border-dashed border-line px-6 py-10 text-center">
            <p className="text-sm text-muted">No one has booked time with you yet.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {bookings.map((b) => (
              <li key={b._id} className="card flex items-center justify-between !p-4">
                <div>
                  <p className="text-sm font-semibold">{b.bookerName}</p>
                  <p className="text-xs text-muted">{b.bookerEmail}</p>
                  {b.notes && <p className="mt-1 text-xs text-muted">"{b.notes}"</p>}
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm">{formatDateLabel(b.date.slice(0, 10))}</p>
                  <p className="font-mono text-xs text-muted">{b.startTime} – {b.endTime}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
