import type { Booking } from "../types";
import { isValidInterval } from "../lib/availability";
import { MINUTES_PER_DAY, minutesToLabel } from "../lib/time";

interface Props {
  bookings: Booking[];
  candidateStart: number | null;
  candidateEnd: number | null;
}

// Default visible window: working hours 07:00–22:00. It is widened to whole hours
// when a booking or the candidate falls outside it, so nothing is ever cut off.
const DEFAULT_WINDOW_START = 7 * 60;
const DEFAULT_WINDOW_END = 22 * 60;

interface Row {
  key: string;
  start: number;
  end: number;
  label: string;
  isCandidate: boolean;
}

const rangeLabel = (start: number, end: number) =>
  `${minutesToLabel(start)}–${minutesToLabel(end)}`;

/**
 * Hours between two tick labels so that at most `maxLabels` intervals fit. A step that divides
 * the window evenly is preferred, so the labels stay evenly spaced up to the last one.
 */
function labelStep(hours: number, maxLabels: number): number {
  const steps = [1, 2, 3, 4, 6, 8, 12];
  return (
    steps.find((s) => hours / s <= maxLabels && hours % s === 0) ??
    steps.find((s) => Math.ceil(hours / s) <= maxLabels) ??
    12
  );
}

/** Whether the label for hour `offset` is shown with `step`: every step, plus always the last hour. */
function showsLabel(offset: number, hours: number, step: number): boolean {
  if (offset === hours) return true;
  // Skip a step label that is less than one full step before the last label,
  // otherwise the two would overlap or touch (e.g. 22:00 and 23:00 for 06:00–23:00).
  return offset % step === 0 && hours - offset >= step;
}

export default function Timeline({ bookings, candidateStart, candidateEnd }: Props) {
  const hasCandidate =
    candidateStart !== null &&
    candidateEnd !== null &&
    isValidInterval(candidateStart, candidateEnd);

  // Sort a copy: the bookings prop is never mutated.
  const rows: Row[] = bookings.map((b) => ({
    key: b.id,
    start: b.start,
    end: b.end,
    label: b.bookedBy,
    isCandidate: false,
  }));
  if (hasCandidate) {
    rows.push({
      key: "candidate",
      start: candidateStart,
      end: candidateEnd,
      label: "Your request",
      isCandidate: true,
    });
  }
  rows.sort((a, b) => a.start - b.start || a.end - b.end);

  // Visible window in whole hours.
  const windowStart = Math.max(
    0,
    Math.min(DEFAULT_WINDOW_START, ...rows.map((r) => Math.floor(r.start / 60) * 60))
  );
  const windowEnd = Math.min(
    MINUTES_PER_DAY,
    Math.max(DEFAULT_WINDOW_END, ...rows.map((r) => Math.ceil(r.end / 60) * 60))
  );
  const range = windowEnd - windowStart;
  const hours = range / 60;
  const toPercent = (min: number) => ((min - windowStart) / range) * 100;

  // Hour grid lines: every 1 h from the `sm` breakpoint, every few hours on a phone.
  // Tick labels: as many as fit. The card is full width below `lg` (room for every hour)
  // and half width from `lg` (every few hours). CSS only, no measuring in JS.
  const phoneStep = labelStep(hours, 6);
  const tabletStep = labelStep(hours, 15);
  const desktopStep = labelStep(hours, 8);
  const ticks = Array.from({ length: hours + 1 }, (_, i) => i);
  const tickClass = (i: number) =>
    [
      showsLabel(i, hours, phoneStep) ? "block" : "hidden",
      showsLabel(i, hours, tabletStep) ? "sm:block" : "sm:hidden",
      showsLabel(i, hours, desktopStep) ? "lg:block" : "lg:hidden",
    ].join(" ");

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
        Today&rsquo;s Schedule
      </h4>

      {/* Visual bar. The table below carries the same information for screen readers. */}
      <div className="px-3" aria-hidden="true">
        <div className="relative h-8 overflow-hidden rounded-lg bg-white ring-1 ring-slate-200">
          {/* Hour grid lines */}
          {ticks.slice(1, -1).map((i) => (
            <div
              key={`grid-${i}`}
              className={`absolute top-0 h-full w-px bg-slate-100 ${
                i % phoneStep === 0 ? "" : "hidden sm:block"
              }`}
              style={{ left: `${toPercent(windowStart + i * 60)}%` }}
            />
          ))}

          {/* Existing bookings. Names are not written inside the blocks: a 1-hour block is too
              narrow for them. The table below shows them in full; the tooltip stays for mouse users. */}
          {bookings.map((b) => (
            <div
              key={b.id}
              className="absolute top-0 h-full border-x border-white bg-slate-300"
              style={{
                left: `${toPercent(b.start)}%`,
                width: `${toPercent(b.end) - toPercent(b.start)}%`,
              }}
              title={`${rangeLabel(b.start, b.end)} • ${b.bookedBy}`}
            />
          ))}

          {/* Candidate interval */}
          {hasCandidate && (
            <div
              className="absolute top-0 h-full border-x-2 border-sky-600 bg-sky-200/70"
              style={{
                left: `${toPercent(candidateStart)}%`,
                width: `${toPercent(candidateEnd) - toPercent(candidateStart)}%`,
              }}
              title={`${rangeLabel(candidateStart, candidateEnd)} • Your request`}
            />
          )}
        </div>

        {/* Tick labels, centred under their hour; the px-3 inset keeps the first and last inside the card. */}
        <div className="relative mt-1 h-4">
          {ticks.map((i) => {
            const minute = windowStart + i * 60;
            return (
              <span
                key={`tick-${i}`}
                className={`absolute -translate-x-1/2 whitespace-nowrap text-xs tabular-nums text-slate-500 ${tickClass(i)}`}
                style={{ left: `${toPercent(minute)}%` }}
              >
                {minutesToLabel(minute)}
              </span>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500" aria-hidden="true">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-slate-300" /> Existing booking
        </span>
        {hasCandidate && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border-x-2 border-sky-600 bg-sky-200/70" /> Your request
          </span>
        )}
      </div>

      {/* Readable list of the day: full times and names, no hover needed. */}
      <table className="mt-3 w-full border-collapse text-left text-sm">
        <caption className="sr-only">
          Bookings for the selected room
        </caption>
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <th scope="col" className="w-32 py-1 pl-1 pr-3 font-semibold">
              Time
            </th>
            <th scope="col" className="py-1 font-semibold">
              Booked by
            </th>
          </tr>
        </thead>
        <tbody>
          {/* The empty state depends on the room's bookings only, so it stays next to a request. */}
          {bookings.length === 0 && (
            <tr className="border-b border-slate-100">
              <td colSpan={2} className="py-1 pl-1 text-slate-500">
                No bookings today
              </td>
            </tr>
          )}
          {rows.map((r) => (
            <tr
              key={r.key}
              className={
                r.isCandidate
                  ? "border-b border-slate-100 bg-sky-100 font-semibold text-sky-900"
                  : "border-b border-slate-100 text-slate-700"
              }
            >
              <td className="whitespace-nowrap py-1 pl-1 pr-3 tabular-nums">
                {rangeLabel(r.start, r.end)}
              </td>
              <td className="break-words py-1 pr-1">{r.label}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
