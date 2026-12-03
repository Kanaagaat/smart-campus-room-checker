import { CalendarClock } from "lucide-react";
import type { Booking, Room } from "../types";
import { findFreeSlots, suggestedRequest } from "../lib/freeSlots";
import { minutesToLabel } from "../lib/time";

interface Props {
  room: Room;
  bookings: Booking[];
  currentTime: number;
  /** Fills the booking form; the student still presses Check Availability. */
  onPick: (startLabel: string, endLabel: string) => void;
}

function lengthLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** Issue #6: free intervals of the selected room for the rest of today (suggestions only). */
export default function FreeSlots({ room, bookings, currentTime, onPick }: Props) {
  const slots = findFreeSlots(room, bookings, currentTime);

  return (
    <section
      aria-labelledby="free-slots-title"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <h4
        id="free-slots-title"
        className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500"
      >
        <CalendarClock className="h-4 w-4" /> Free slots today
      </h4>
      <p className="mb-3 text-xs text-slate-500">
        Suggestions from {minutesToLabel(currentTime)} on. Fill puts up to 2 h of a slot into the form;
        press Check Availability to confirm.
      </p>

      {room.blocked ? (
        <p className="text-sm text-slate-600">No free slots: this room is blocked.</p>
      ) : slots.length === 0 ? (
        <p className="text-sm text-slate-600">No free slots left today.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {slots.map((slot) => {
            const req = suggestedRequest(slot);
            const from = minutesToLabel(req.start);
            const to = minutesToLabel(req.end);
            return (
              <li key={slot.start} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="text-sm text-slate-700">
                  <span className="font-medium tabular-nums">
                    {minutesToLabel(slot.start)}–{minutesToLabel(slot.end)}
                  </span>{" "}
                  <span className="text-xs text-slate-500">({lengthLabel(slot.end - slot.start)} free)</span>
                </span>
                <button
                  type="button"
                  onClick={() => onPick(from, to)}
                  className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-medium text-sky-700 transition hover:bg-sky-100 focus:outline-none focus:ring-2 focus:ring-sky-400"
                >
                  Fill {from}–{to}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
