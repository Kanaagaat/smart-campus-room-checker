import type { Room, Booking, CheckResult, Violation } from "../types";
import { MINUTES_PER_DAY, minutesToLabel } from "./time";

export const MAX_DURATION = 120;

export function getRoomBookings(bookings: Booking[], roomId: string): Booking[] {
  return bookings.filter((b) => b.roomId === roomId);
}

export function isValidInterval(start: number, end: number): boolean {
  return (
    Number.isFinite(start) &&
    Number.isFinite(end) &&
    start >= 0 &&
    start < end &&
    end <= MINUTES_PER_DAY
  );
}

/** Two intervals overlap if start < otherEnd && end > otherStart. Touching endpoints are NOT overlap. */
function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && aEnd > bStart;
}

/**
 * AC1: 0 ≤ start < end ≤ 1440 and start > currentTime
 * AC2: duration ≤ 120
 * AC3: room not blocked
 * AC4: no overlap with existing bookings (touching allowed)
 */
export function findViolations(
  start: number,
  end: number,
  currentTime: number,
  room: Room,
  existingBookings: Booking[]
): Violation[] {
  const violations: Violation[] = [];

  // Guard – reject non-finite inputs (e.g. empty time fields) before any
  // comparison, since NaN comparisons are always false and would silently
  // bypass every check below, producing a false "available".
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return [{ code: "invalid_time", message: "Start and end times must be provided." }];
  }

  // AC1 – interval validity
  if (start < 0) {
    violations.push({ code: "invalid_time", message: "Start time must be at or after 00:00." });
  }
  if (end > MINUTES_PER_DAY) {
    violations.push({ code: "invalid_time", message: "End time cannot exceed 24:00 (1440 min)." });
  }
  if (start >= end) {
    violations.push({ code: "invalid_time", message: "Start time must be before end time." });
  }
  if (start <= currentTime) {
    violations.push({
      code: "past_time",
      message: `Start time must be after the current time (${minutesToLabel(currentTime)}).`,
    });
  }

  // AC2 – duration limit (only check if interval is valid enough to compute)
  if (start < end) {
    const duration = end - start;
    if (duration > MAX_DURATION) {
      // Issue #1: keep the rule sentence and add an actionable hint (how much to shorten and the
      // latest end time that passes AC2). The hint is only added for an interval inside 00:00-24:00:
      // outside it the invalid_time reason already explains the problem, and a suggested end such
      // as "24:00" or "-2:-20" would not be a usable time (review on PR #4).
      const rule = `Booking duration is ${duration} min — maximum allowed is ${MAX_DURATION} min.`;
      const hint = isValidInterval(start, end)
        ? ` Shorten it by ${duration - MAX_DURATION} min: choose an end time of ${minutesToLabel(start + MAX_DURATION)} or earlier.`
        : "";
      violations.push({ code: "duration_exceeded", message: rule + hint });
    }
  }

  // AC3 – room blocked
  if (room.blocked) {
    violations.push({
      code: "blocked",
      message: `“${room.name}” is currently blocked and cannot be booked.`,
    });
  }

  // AC4 – overlap check (only meaningful for a valid interval)
  if (isValidInterval(start, end)) {
    // Sort bookings by start time so conflicts are listed in time order.
    const conflicts = getRoomBookings(existingBookings, room.id)
      .sort((a, b) => a.start - b.start)
      .filter((b) => overlaps(start, end, b.start, b.end));
    if (conflicts.length > 0) {
      const detail = conflicts
        .map((c) => `${minutesToLabel(c.start)}–${minutesToLabel(c.end)} (${c.bookedBy})`)
        .join(", ");
      violations.push({ code: "overlap", message: `Overlaps existing booking(s): ${detail}.` });
    }
  }

  return violations;
}

/** The public result: unavailable if any rule failed; reasons are the messages in rule order. */
export function toCheckResult(violations: Violation[]): CheckResult {
  return {
    decision: violations.length === 0 ? "available" : "unavailable",
    reasons: violations.map((v) => v.message),
  };
}

export function checkAvailability(
  start: number,
  end: number,
  currentTime: number,
  room: Room,
  existingBookings: Booking[]
): CheckResult {
  return toCheckResult(findViolations(start, end, currentTime, room, existingBookings));
}
