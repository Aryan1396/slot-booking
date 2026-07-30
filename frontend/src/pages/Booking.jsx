import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Calendar from '../components/Calendar.jsx';
import TimeSlots from '../components/TimeSlots.jsx';
import NotFound from './NotFound.jsx';
import { bookingApi } from '../services/api.js';

function formatDateLabel(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

const initialForm = { name: '', email: '', notes: '' };

export default function Booking() {
  const { slug } = useParams();

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [host, setHost] = useState(null);
  const [availableDates, setAvailableDates] = useState(new Set());

  const [selectedDate, setSelectedDate] = useState(null);
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);

  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmed, setConfirmed] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    bookingApi
      .getPublic(slug)
      .then((res) => {
        if (!active) return;
        setHost(res.data.data.host);
        setAvailableDates(new Set(res.data.data.availableDates));
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 404) setNotFound(true);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [slug]);

  const handleSelectDate = (iso) => {
    setSelectedDate(iso);
    setSelectedSlot(null);
    setConfirmed(null);
    setSlotsLoading(true);
    bookingApi
      .getSlots(slug, iso)
      .then((res) => setSlots(res.data.data.slots))
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false));
  };

  const handleSelectSlot = (slot) => {
    setSelectedSlot(slot);
    setConfirmed(null);
    setSubmitError('');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const errors = {};
    if (!form.name.trim()) errors.name = 'Enter your name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errors.email = 'Enter a valid email.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleBook = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!selectedSlot || !validate()) return;

    setSubmitting(true);
    try {
      const res = await bookingApi.book(slug, {
        date: selectedDate,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        name: form.name,
        email: form.email,
        notes: form.notes,
      });
      setConfirmed(res.data.data.booking);
      setSlots((prev) => prev.filter((s) => s.startTime !== selectedSlot.startTime));
      setSelectedSlot(null);
      setForm(initialForm);
    } catch (err) {
      setSubmitError(err.message);
      if (err.status === 409) {
        // Someone else took it first — refresh the list so it disappears.
        handleSelectDate(selectedDate);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="mx-auto max-w-3xl px-6 py-24 text-center text-sm text-muted">Loading booking page…</div>;
  }

  if (notFound) {
    return <NotFound />;
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <div className="mb-10 text-center">
        <p className="text-xs font-semibold uppercase tracking-wide text-field-600">Book time with</p>
        <h1 className="mt-1 text-2xl font-semibold">{host?.name}</h1>
        <p className="mt-2 text-sm text-muted">Pick a day, then choose an open time.</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,360px)_1fr]">
        <Calendar selectedDate={selectedDate} onSelect={handleSelectDate} selectableDates={availableDates} disablePast />

        <div>
          {!selectedDate ? (
            <div className="flex h-full min-h-[240px] items-center justify-center rounded-xl2 border border-dashed border-line px-6 text-center">
              <p className="text-sm text-muted">Select a highlighted date to see open times.</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <h2 className="mb-3 text-sm font-semibold">{formatDateLabel(selectedDate)}</h2>
                <TimeSlots
                  slots={slots}
                  selected={selectedSlot}
                  onSelect={handleSelectSlot}
                  loading={slotsLoading}
                  emptyMessage="Every slot on this day is booked. Try another date."
                />
              </div>

              {selectedSlot && !confirmed && (
                <form onSubmit={handleBook} noValidate className="card space-y-4">
                  <div>
                    <p className="text-sm font-semibold">
                      Booking {selectedSlot.startTime} – {selectedSlot.endTime}
                    </p>
                    <p className="text-xs text-muted">{formatDateLabel(selectedDate)}</p>
                  </div>

                  <div>
                    <label className="label" htmlFor="name">Your name</label>
                    <input
                      id="name"
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="Jane Doe"
                    />
                    {fieldErrors.name && <p className="mt-1 text-xs text-red-600">{fieldErrors.name}</p>}
                  </div>

                  <div>
                    <label className="label" htmlFor="email">Your email</label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="you@example.com"
                    />
                    {fieldErrors.email && <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>}
                  </div>

                  <div>
                    <label className="label" htmlFor="notes">Notes (optional)</label>
                    <textarea
                      id="notes"
                      name="notes"
                      value={form.notes}
                      onChange={handleChange}
                      rows={3}
                      className="input-field resize-none"
                      placeholder="Anything the host should know?"
                    />
                  </div>

                  {submitError && (
                    <div className="rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700" role="alert">
                      {submitError}
                    </div>
                  )}

                  <button type="submit" disabled={submitting} className="btn-primary w-full">
                    {submitting ? 'Booking…' : 'Book this time'}
                  </button>
                </form>
              )}

              {confirmed && (
                <div className="card border-field-400 bg-field-50/60">
                  <p className="text-sm font-semibold text-field-700">You're booked!</p>
                  <p className="mt-1 text-sm text-ink">
                    {formatDateLabel(confirmed.date.slice(0, 10))} · {confirmed.startTime} – {confirmed.endTime}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Booked under {confirmed.bookerEmail}. Save this page or take a screenshot — it's your record of
                    the booking.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
