import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, CalendarX2 } from 'lucide-react';
import { availabilityApi, CalendarDay, Slot } from '@shared/services/availabilityApi';
import { Skeleton, ErrorState } from '@shared/components/primitives';

export interface SlotSelection { date: string; startTime: string; label: string }

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const monthKey = (d: string) => d.slice(0, 7);
const monthLabel = (ym: string) =>
  new Date(`${ym}-01T00:00:00Z`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
export const longDate = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

/**
 * Interactive month calendar + time slots backed by the server's real availability.
 * Past dates, closed days and full / blocked / too-soon slots are disabled.
 */
export const SlotPicker: React.FC<{
  value: SlotSelection | null;
  onChange: (v: SlotSelection | null) => void;
  excludeSlot?: { date: string; startTime: string } | null; // current slot when rescheduling
}> = ({ value, onChange, excludeSlot }) => {
  const [days, setDays] = useState<CalendarDay[]>([]);
  const [loadingDays, setLoadingDays] = useState(true);
  const [daysError, setDaysError] = useState('');
  const [month, setMonth] = useState('');
  const [date, setDate] = useState<string>(value?.date || '');
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState('');

  const loadDays = () => {
    setLoadingDays(true);
    setDaysError('');
    availabilityApi.calendar(undefined, 45)
      .then((r) => {
        setDays(r.dates);
        const firstOpen = r.dates.find((d) => d.isAvailable)?.date;
        setMonth(monthKey(value?.date || firstOpen || r.dates[0]?.date || ''));
        if (!date && firstOpen) setDate(firstOpen);
      })
      .catch((e) => setDaysError(e.message))
      .finally(() => setLoadingDays(false));
  };
  useEffect(loadDays, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadSlots = (d: string) => {
    setLoadingSlots(true);
    setSlotsError('');
    availabilityApi.daySlots(d)
      .then((r) => setSlots(r.slots))
      .catch((e) => setSlotsError(e.message))
      .finally(() => setLoadingSlots(false));
  };
  useEffect(() => { if (date) loadSlots(date); }, [date]);

  const byDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const months = useMemo(() => [...new Set(days.map((d) => monthKey(d.date)))], [days]);

  // Build the visible month grid (leading blanks for weekday alignment)
  const grid = useMemo(() => {
    if (!month) return [];
    const first = new Date(`${month}-01T00:00:00Z`);
    const daysInMonth = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    const cells: (string | null)[] = Array(first.getUTCDay()).fill(null);
    for (let i = 1; i <= daysInMonth; i++) cells.push(`${month}-${String(i).padStart(2, '0')}`);
    return cells;
  }, [month]);

  const pickDate = (d: string) => {
    setDate(d);
    if (value?.date !== d) onChange(null);
  };

  const onGridKey = (e: React.KeyboardEvent, d: string) => {
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!delta) return;
    e.preventDefault();
    const next = new Date(`${d}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + delta);
    const nd = next.toISOString().slice(0, 10);
    if (!byDate.has(nd)) return;
    if (monthKey(nd) !== month) setMonth(monthKey(nd));
    window.setTimeout(() => document.querySelector<HTMLButtonElement>(`[data-date="${nd}"]`)?.focus(), 0);
  };

  if (daysError) return <ErrorState message={daysError} onRetry={loadDays} />;

  const mi = months.indexOf(month);

  return (
    <div className="grid md:grid-cols-[1.1fr_1fr] gap-5">
      {/* Calendar */}
      <div className="rounded-2xl border border-[#E7E6E6] p-4 bg-white">
        <div className="flex items-center justify-between mb-3">
          <button type="button" onClick={() => setMonth(months[mi - 1])} disabled={mi <= 0}
            className="p-1.5 rounded-lg hover:bg-[#F5F5F5] disabled:opacity-30" aria-label="Previous month">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <p className="text-sm font-black" aria-live="polite">{month ? monthLabel(month) : '…'}</p>
          <button type="button" onClick={() => setMonth(months[mi + 1])} disabled={mi < 0 || mi >= months.length - 1}
            className="p-1.5 rounded-lg hover:bg-[#F5F5F5] disabled:opacity-30" aria-label="Next month">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center" role="grid" aria-label="Choose a date">
          {WEEKDAYS.map((w) => <div key={w} className="text-[10px] font-extrabold uppercase text-[#8A8587] py-1" role="columnheader">{w}</div>)}
          {loadingDays
            ? Array.from({ length: 35 }).map((_, i) => <Skeleton key={i} className="h-9 rounded-lg" />)
            : grid.map((d, i) => {
              if (!d) return <div key={`b${i}`} />;
              const info = byDate.get(d);
              const enabled = !!info?.isAvailable;
              const selected = d === date;
              const dayNum = Number(d.slice(8));
              return (
                <button
                  key={d}
                  type="button"
                  data-date={d}
                  role="gridcell"
                  disabled={!enabled}
                  aria-selected={selected}
                  aria-label={`${longDate(d)}${enabled ? `, ${info!.availableSlots} slots available` : `, unavailable${info?.closedReason ? ` (${info.closedReason})` : ''}`}`}
                  onClick={() => pickDate(d)}
                  onKeyDown={(e) => onGridKey(e, d)}
                  className={`relative h-9 rounded-lg text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black ${
                    selected ? 'bg-black text-[#F9C935] shadow-md'
                      : enabled ? 'text-black hover:bg-[#FFF9D2]'
                        : 'text-[#CFCDCE] cursor-not-allowed line-through decoration-1'
                  }`}
                >
                  {dayNum}
                  {enabled && !selected && <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#F9C935]" aria-hidden />}
                </button>
              );
            })}
        </div>
        <p className="mt-3 text-[11px] text-[#8A8587]">Times shown in India Standard Time (IST).</p>
      </div>

      {/* Slots */}
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#272324] mb-2">
          {date ? longDate(date) : 'Select a date'}
        </p>
        {slotsError && <ErrorState message={slotsError} onRetry={() => loadSlots(date)} />}
        {loadingSlots ? (
          <div className="grid grid-cols-1 gap-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-xl" />)}</div>
        ) : date && !slotsError && (
          slots.some((s) => s.available) || slots.length ? (
            <div className="grid grid-cols-1 gap-2" role="radiogroup" aria-label="Available time slots">
              {slots.map((s) => {
                const isCurrent = excludeSlot?.date === date && excludeSlot?.startTime === s.startTime;
                const disabled = !s.available || isCurrent;
                const selected = value?.date === date && value.startTime === s.startTime;
                return (
                  <button
                    key={s.startTime}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={disabled}
                    onClick={() => onChange({ date, startTime: s.startTime, label: s.label })}
                    className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black ${
                      selected ? 'border-black bg-[#FFF9D2] ring-1 ring-black'
                        : disabled ? 'border-[#E7E6E6] bg-[#F5F5F5] text-[#B4B1B2] cursor-not-allowed'
                          : 'border-[#E7E6E6] bg-white hover:border-[#F9C935]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 text-sm font-bold">
                      <Clock className="w-4 h-4" aria-hidden /> {s.label}
                    </span>
                    <span className={`text-[11px] font-extrabold ${disabled ? '' : s.fewLeft ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {isCurrent ? 'Current slot' : disabled ? (s.reason || 'Unavailable') : s.fewLeft ? 'Last spot' : 'Available'}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#CFCDCE] p-6 text-center">
              <CalendarX2 className="w-6 h-6 mx-auto text-[#8A8587]" aria-hidden />
              <p className="text-sm font-bold mt-2">No slots on this day</p>
              <p className="text-xs text-[#635E60]">Please choose another date.</p>
            </div>
          )
        )}
      </div>
    </div>
  );
};
