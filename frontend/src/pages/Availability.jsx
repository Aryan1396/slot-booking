import { useMemo, useState } from 'react';
import Calendar from '../components/Calendar.jsx';
import { useAvailability } from '../hooks/useAvailability.js';
import { useAuth } from '../context/AuthContext.jsx';

function formatDateLabel(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export default function Availability() {
  const { slots, addSlot, removeSlot, saving, error, link, generateLink, generatingLink, loadSaved, loadingSaved } =
    useAvailability();
  const { setUser, user } = useAuth();

  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [slotDuration, setSlotDuration] = useState(30);
  const [formError, setFormError] = useState('');
  const [copySuccess, setCopySuccess] = useState(false);

  const groupedSlots = useMemo(() => {
    const groups = {};
    slots.forEach((slot) => {
      const key = slot.date.slice(0, 10);
      groups[key] = groups[key] || [];
      groups[key].push(slot);
    });
    return groups;
  }, [slots]);

  const validateForm = () => {
    if (!date) return 'Please choose a date.';
    if (!startTime || !endTime) return 'Please set a start and end time.';
    if (startTime >= endTime) return 'End time must be after start time.';
    if (Number(slotDuration) < 5) return 'Slot length must be at least 5 minutes.';
    return '';
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validationMessage = validateForm();
    setFormError(validationMessage);
    if (validationMessage) return;

    try {
      await addSlot({ date, startTime, endTime, slotDuration: Number(slotDuration) });
      setDate('');
    } catch {
      // surfaced via the hook's `error` state
    }
  };

  const handleGenerateLink = async () => {
    const path = await generateLink().catch(() => null);
    if (path) {
      const slug = path.split('/').pop();
      setUser((prev) => (prev ? { ...prev, bookingSlug: slug } : prev));
    }
  };

  const fullLink = link ? `${window.location.origin}${link}` : user?.bookingSlug ? `${window.location.origin}/book/${user.bookingSlug}` : null;

  const handleCopy = async () => {
    if (!fullLink) return;
    await navigator.clipboard.writeText(fullLink);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">Availability</h1>
        <p className="mt-2 text-sm text-muted">
          Add the dates and hours you're free. Each save adds one window to the list below — refreshing this page
          clears the list from view, but every window you've saved stays stored.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,360px)_1fr]">
        <div className="space-y-6">
          <Calendar selectedDate={date || null} onSelect={setDate} disablePast />

          <form onSubmit={handleSave} className="card space-y-4">
            <div>
              <label className="label">Selected date</label>
              <p className="font-mono text-sm">{date ? formatDateLabel(date) : 'Pick a date above'}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="startTime">Start time</label>
                <input
                  id="startTime"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label" htmlFor="endTime">End time</label>
                <input
                  id="endTime"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="slotDuration">Slot length (minutes)</label>
              <input
                id="slotDuration"
                type="number"
                min={5}
                max={240}
                step={5}
                value={slotDuration}
                onChange={(e) => setSlotDuration(e.target.value)}
                className="input-field"
              />
            </div>

            {(formError || error) && (
              <div className="rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700" role="alert">
                {formError || error}
              </div>
            )}

            <button type="submit" disabled={saving} className="btn-primary w-full">
              {saving ? 'Saving…' : 'Save availability'}
            </button>
          </form>

          <div className="card">
            <h2 className="text-sm font-semibold">Booking link</h2>
            <p className="mt-1 text-xs text-muted">
              Generate one link that always reflects your latest availability.
            </p>

            {fullLink ? (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-line bg-paper px-3 py-2">
                <span className="flex-1 truncate font-mono text-xs">{fullLink}</span>
                <button type="button" onClick={handleCopy} className="btn-secondary !px-3 !py-1.5 text-xs">
                  {copySuccess ? 'Copied' : 'Copy'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleGenerateLink}
                disabled={generatingLink}
                className="btn-primary mt-3 w-full"
              >
                {generatingLink ? 'Generating…' : 'Generate link'}
              </button>
            )}
          </div>
        </div>

        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
              Saved for this session ({slots.length})
            </h2>
            <button type="button" onClick={loadSaved} disabled={loadingSaved} className="text-xs font-semibold text-field-600 hover:underline disabled:opacity-50">
              {loadingSaved ? 'Loading…' : 'Reload from server'}
            </button>
          </div>

          {Object.keys(groupedSlots).length === 0 ? (
            <div className="rounded-xl2 border border-dashed border-line px-6 py-14 text-center">
              <p className="text-sm text-muted">
                Nothing showing right now. Add a window on the left, or click "Reload from server" to pull in
                everything you've saved previously.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {Object.entries(groupedSlots).map(([dateKey, daySlots]) => (
                <div key={dateKey} className="card">
                  <p className="mb-3 font-display text-sm font-semibold">{formatDateLabel(dateKey)}</p>
                  <ul className="space-y-2">
                    {daySlots.map((slot) => (
                      <li
                        key={slot._id}
                        className="flex items-center justify-between rounded-lg border border-line bg-paper px-3.5 py-2.5"
                      >
                        <span className="font-mono text-sm">
                          {slot.startTime} – {slot.endTime}
                          <span className="ml-2 text-xs text-muted">({slot.slotDuration}m slots)</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => removeSlot(slot._id)}
                          className="text-xs font-semibold text-muted transition hover:text-red-600"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
