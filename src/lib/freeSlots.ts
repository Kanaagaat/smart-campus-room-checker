import type { Booking, Room } from "../types";
import { MAX_DURATION } from "./availability";

/** The latest value an <input type="time"> accepts (23:59). */
export const LAST_MINUTE = 23 * 60 + 59;
/** Suggested starts are rounded up to a quarter hour. */
export const SLOT_STEP = 15;
/** Gaps shorter than this are not worth suggesting. */
export const MIN_SLOT = 15;

export interface FreeSlot {
  start: number; // minutes from midnight
  end: number; // minutes from midnight
}

/**
 * First quarter hour strictly after the current time (AC1: the start must be after "now").
 * Only this first start is rounded. A slot after a booking starts exactly at the booking's end,
 * even off the quarter hour (10:07), because touching is allowed (AC4) and no minutes are lost.
 */
export function firstStartAfter(currentTime: number): number {
  return (Math.floor(currentTime / SLOT_STEP) + 1) * SLOT_STEP;
}

/**
 * Free intervals of one room for the rest of the day (Issue #6).
 * Display only: the checker in availability.ts still decides. Touching a booking is allowed (AC4),
 * so a slot may end exactly where a booking starts. A blocked room has no free slots (AC3, F3).
 * The bookings array is not mutated.
 */
export function findFreeSlots(room: Room, roomBookings: Booking[], currentTime: number): FreeSlot[] {
  if (room.blocked) return [];

  const sorted = roomBookings
    .filter((b) => b.roomId === room.id)
    .slice()
    .sort((a, b) => a.start - b.start);

  const slots: FreeSlot[] = [];
  let cursor = firstStartAfter(currentTime);

  for (const b of sorted) {
    if (b.start - cursor >= MIN_SLOT) slots.push({ start: cursor, end: b.start });
    cursor = Math.max(cursor, b.end);
  }
  if (LAST_MINUTE - cursor >= MIN_SLOT) slots.push({ start: cursor, end: LAST_MINUTE });

  return slots;
}

/** The request a click fills in: the slot start and at most MAX_DURATION minutes (AC2). */
export function suggestedRequest(slot: FreeSlot): FreeSlot {
  return { start: slot.start, end: Math.min(slot.end, slot.start + MAX_DURATION) };
}
