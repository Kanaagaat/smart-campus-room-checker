// Shared acceptance vectors for Practice work #12 (code-based vs low-code).
// The same data drives both tracks, so the two implementations are tested with identical inputs.
// Fixture: one fictional room (Study Room C, id C310), two fictional bookings, simulated "now" = 09:00.

export const NOW_LABEL = "09:00";
export const ROOM_ID = "C310";
export const FIXTURE_BOOKINGS = [
  { start: "10:00", end: "11:00", bookedBy: "Study Group J" },
  { start: "15:00", end: "16:00", bookedBy: "Book Club" },
] as const;

/** Text the UI shows for an available result (ResultBanner). The engine returns no message for it. */
export const AVAILABLE_MESSAGE = "This room is free for the selected time slot.";

export interface Vector {
  id: string;
  ac: string;
  title: string;
  start: string; // HH:MM
  durationMin: number;
  blocked: boolean;
  expectAvailable: boolean;
  expectReason: "available" | "invalid_time" | "past_time" | "duration_exceeded" | "blocked" | "overlap";
  /** A fragment that must appear in the visible message (empty for available). */
  expectMessage: string;
}

export const VECTORS: Vector[] = [
  { id: "T1", ac: "AC1-AC4", title: "valid free interval", start: "12:00", durationMin: 60, blocked: false, expectAvailable: true, expectReason: "available", expectMessage: "" },
  { id: "T2", ac: "AC3", title: "overlap with an existing booking", start: "10:30", durationMin: 60, blocked: false, expectAvailable: false, expectReason: "overlap", expectMessage: "Overlaps existing booking" },
  { id: "T3", ac: "AC4", title: "blocked room", start: "12:00", durationMin: 60, blocked: true, expectAvailable: false, expectReason: "blocked", expectMessage: "is currently blocked" },
  { id: "T4", ac: "AC2, AC6", title: "duration = 0 minutes", start: "12:00", durationMin: 0, blocked: false, expectAvailable: false, expectReason: "invalid_time", expectMessage: "Start time must be before end time" },
  { id: "T5", ac: "AC2, AC6", title: "duration = 121 minutes", start: "12:00", durationMin: 121, blocked: false, expectAvailable: false, expectReason: "duration_exceeded", expectMessage: "maximum allowed is 120" },
  { id: "T6", ac: "AC1, AC6", title: "past start time (08:00, now 09:00)", start: "08:00", durationMin: 30, blocked: false, expectAvailable: false, expectReason: "past_time", expectMessage: "must be after the current time" },
  { id: "T7", ac: "AC3", title: "adjacent non-overlapping interval (starts at the end of a booking)", start: "11:00", durationMin: 60, blocked: false, expectAvailable: true, expectReason: "available", expectMessage: "" },
];

/** Extra checks beyond the eight required cases. */
export const EXTRA_VECTORS: Vector[] = [
  { id: "T7b", ac: "AC3", title: "adjacent interval that ends exactly when a booking starts (14:00-15:00)", start: "14:00", durationMin: 60, blocked: false, expectAvailable: true, expectReason: "available", expectMessage: "" },
  { id: "T9", ac: "AC2", title: "boundary: duration = 120 minutes is allowed", start: "12:00", durationMin: 120, blocked: false, expectAvailable: true, expectReason: "available", expectMessage: "" },
  { id: "T10", ac: "AC1", title: "boundary: start equal to now (09:00) is not in the future", start: "09:00", durationMin: 30, blocked: false, expectAvailable: false, expectReason: "past_time", expectMessage: "must be after the current time" },
];
