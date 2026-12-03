import type { Booking } from "../types";
import { isValidInterval } from "../lib/availability";
import { MINUTES_PER_DAY, minutesToLabel } from "../lib/time";

interface Props {
  bookings: Booking[];
  candidateStart: number | null;
  candidateEnd: number | null;
}

const DAY_START = 0;
const DAY_END = MINUTES_PER_DAY;
const RANGE = DAY_END - DAY_START;

export default function Timeline({ bookings, candidateStart, candidateEnd }: Props) {
  const toPercent = (min: number) => ((min - DAY_START) / RANGE) * 100;

  // Hour tick marks every 3 hours
  const ticks = [0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => h * 60);

  const hasCandidate =
    candidateStart !== null &&
    candidateEnd !== null &&
    isValidInterval(candidateStart, candidateEnd);

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
        Today&rsquo;s Schedule
      </h4>

      {/* Track */}
      <div className="relative h-12 overflow-hidden rounded-lg bg-white ring-1 ring-slate-200">
        {/* Existing bookings */}
        {bookings.map((b) => (
          <div
            key={b.id}
            className="absolute top-0 flex h-full items-center justify-center overflow-hidden bg-slate-300 px-1"
            style={{
              left: `${toPercent(b.start)}%`,
              width: `${toPercent(b.end) - toPercent(b.start)}%`,
            }}
            title={`${minutesToLabel(b.start)}–${minutesToLabel(b.end)} • ${b.bookedBy}`}
          >
            <span className="truncate text-[10px] font-medium text-slate-700">{b.bookedBy}</span>
          </div>
        ))}

        {/* Candidate interval */}
        {hasCandidate && (
          <div
            className="absolute top-0 flex h-full items-center justify-center border-x-2 border-sky-600 bg-sky-200/70"
            style={{
              left: `${toPercent(candidateStart!)}%`,
              width: `${toPercent(candidateEnd!) - toPercent(candidateStart!)}%`,
            }}
          >
            <span className="truncate text-[10px] font-semibold text-sky-800">Your slot</span>
          </div>
        )}
      </div>

      {/* Tick labels */}
      <div className="relative mt-1 h-4">
        {ticks.map((t) => (
          <span
            key={t}
            className="absolute -translate-x-1/2 text-[10px] text-slate-400"
            style={{ left: `${toPercent(t)}%` }}
          >
            {String(t / 60).padStart(2, "0")}:00
          </span>
        ))}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-slate-300" /> Existing booking
        </span>
        {hasCandidate && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border-x-2 border-sky-600 bg-sky-200/70" /> Your candidate slot
          </span>
        )}
      </div>
    </div>
  );
}
