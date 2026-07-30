function to12Hour(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Renders bookable times as a grid of ticket-style chips. Each chip
 * carries a small perforation dot to echo a torn ticket stub, and uses
 * the mono face so the digits line up like a departures board.
 */
export default function TimeSlots({ slots, selected, onSelect, loading, emptyMessage }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-11 animate-pulse rounded-full bg-line/60" />
        ))}
      </div>
    );
  }

  if (!slots || slots.length === 0) {
    return (
      <div className="rounded-xl2 border border-dashed border-line bg-white/60 px-6 py-10 text-center">
        <p className="text-sm text-muted">{emptyMessage || 'No open times for this date.'}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
      {slots.map((slot) => {
        const isSelected = selected?.startTime === slot.startTime;
        return (
          <button
            key={slot.startTime}
            type="button"
            onClick={() => onSelect(slot)}
            className={[
              'relative flex h-11 items-center justify-center gap-1.5 rounded-full border px-3 font-mono text-[13px] font-medium transition',
              isSelected
                ? 'border-field-500 bg-field-500 text-white shadow-card'
                : 'border-line bg-white text-ink hover:border-field-400 hover:text-field-600',
            ].join(' ')}
          >
            <span
              className={[
                'h-1.5 w-1.5 shrink-0 rounded-full',
                isSelected ? 'bg-white/80' : 'bg-field-400',
              ].join(' ')}
              aria-hidden="true"
            />
            {to12Hour(slot.startTime)}
          </button>
        );
      })}
    </div>
  );
}
