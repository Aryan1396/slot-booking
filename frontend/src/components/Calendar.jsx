import { useMemo, useState } from 'react';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function toISODate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function isSameDate(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// `new Date("YYYY-MM-DD")` is parsed as UTC midnight by the JS spec, which
// shifts to the previous day once rendered in a negative-UTC-offset local
// timezone. Parsing the parts manually keeps "selectedDate" pinned to the
// calendar day the user actually clicked, regardless of timezone.
function parseLocalISODate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * A minimal, dependency-free month calendar.
 *
 * - `selectableDates`: optional Set of ISO date strings ("YYYY-MM-DD").
 *   When provided, only these dates are clickable (used on the public
 *   booking page to show just the host's available days). When omitted,
 *   any present/future date is selectable (used on the dashboard).
 */
export default function Calendar({ selectedDate, onSelect, selectableDates = null, disablePast = true }) {
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const [viewDate, setViewDate] = useState(() => (selectedDate ? parseLocalISODate(selectedDate) : new Date()));

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1);
  const startOffset = firstDayOfMonth.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = useMemo(() => {
    const arr = [];
    for (let i = 0; i < startOffset; i += 1) arr.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) arr.push(new Date(year, month, d));
    return arr;
  }, [startOffset, daysInMonth, year, month]);

  const goToMonth = (delta) => {
    setViewDate(new Date(year, month + delta, 1));
  };

  const isDisabled = (date) => {
    if (disablePast && date < today) return true;
    if (selectableDates) return !selectableDates.has(toISODate(date));
    return false;
  };

  return (
    <div className="card w-full max-w-sm select-none">
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => goToMonth(-1)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-field-50 hover:text-field-600"
        >
          ‹
        </button>
        <p className="font-display text-sm font-semibold tracking-wide">
          {MONTH_NAMES[month]} {year}
        </p>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => goToMonth(1)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-field-50 hover:text-field-600"
        >
          ›
        </button>
      </div>

      <div className="mb-2 grid grid-cols-7 text-center font-mono text-[11px] font-medium text-muted">
        {WEEKDAYS.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center">
        {cells.map((date, idx) => {
          if (!date) return <span key={`empty-${idx}`} />;

          const disabled = isDisabled(date);
          const isSelected = selectedDate && isSameDate(date, parseLocalISODate(selectedDate));
          const isToday = isSameDate(date, today);
          const isAvailable = selectableDates ? selectableDates.has(toISODate(date)) : true;

          return (
            <button
              key={toISODate(date)}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(toISODate(date))}
              className={[
                'relative mx-auto flex h-9 w-9 flex-col items-center justify-center rounded-full font-mono text-[13px] transition',
                disabled
                  ? 'cursor-not-allowed text-line'
                  : 'text-ink hover:bg-field-50',
                isSelected ? 'bg-field-500 text-white hover:bg-field-500' : '',
                isToday && !isSelected ? 'font-bold text-field-600' : '',
              ].join(' ')}
            >
              {date.getDate()}
              {selectableDates && isAvailable && !isSelected && (
                <span className="absolute bottom-1 h-1 w-1 rounded-full bg-field-400" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
