import { describe, it, expect } from "vitest";
import { findFreeSlots, firstStartAfter, suggestedRequest, LAST_MINUTE, type FreeSlot } from "./freeSlots";
import { checkAvailability, getRoomBookings } from "./availability";
import { minutesToLabel } from "./time";
import { rooms, bookings } from "../data/campus";
import type { Booking, Room } from "../types";

const NOW = 540; // 09:00
const fresh = () => structuredClone(bookings);
const room = (id: string): Room => {
  const r = rooms.find((x) => x.id === id);
  if (!r) throw new Error(`unknown room ${id}`);
  return r;
};
const labels = (slots: FreeSlot[]) => slots.map((s) => `${minutesToLabel(s.start)}-${minutesToLabel(s.end)}`);
const slotsFor = (id: string, now: number, data: Booking[] = fresh()) =>
  findFreeSlots(room(id), getRoomBookings(data, id), now);

describe("findFreeSlots (Issue #6)", () => {
  it("Study Room C at 09:00: gaps around 10:00-11:00 and 15:00-16:00, starting at 09:15", () => {
    expect(labels(slotsFor("C310", NOW))).toEqual(["09:15-10:00", "11:00-15:00", "16:00-23:59"]);
  });

  it("a booking that already started (Lecture Hall A 09:00-10:00 at now 09:00) is skipped to its end", () => {
    expect(labels(slotsFor("A101", NOW))).toEqual(["10:00-13:00", "14:00-23:59"]);
  });

  it("a blocked room has no free slots (AC3, F3)", () => {
    expect(slotsFor("B204", NOW)).toEqual([]);
  });

  it("late evening: nothing is left after 23:45", () => {
    expect(slotsFor("C310", 23 * 60 + 45)).toEqual([]);
  });

  it("gaps shorter than 15 minutes are not suggested", () => {
    const data: Booking[] = [
      { id: "x1", roomId: "C310", start: 600, end: 650, bookedBy: "Test A" },
      { id: "x2", roomId: "C310", start: 660, end: 720, bookedBy: "Test B" },
    ];
    expect(labels(findFreeSlots(room("C310"), data, NOW))).toEqual(["09:15-10:00", "12:00-23:59"]);
  });

  it("starts are the first quarter hour strictly after now (AC1)", () => {
    expect(firstStartAfter(540)).toBe(555);
    expect(firstStartAfter(547)).toBe(555);
    expect(firstStartAfter(554)).toBe(555);
    expect(firstStartAfter(555)).toBe(570);
  });

  it("a slot after a booking starts exactly at its end, even off the quarter hour (AC4)", () => {
    const data: Booking[] = [{ id: "x1", roomId: "C310", start: 600, end: 607, bookedBy: "Test A" }];
    const slots = findFreeSlots(room("C310"), data, NOW);
    expect(labels(slots)).toEqual(["09:15-10:00", "10:07-23:59"]);
    const req = suggestedRequest(slots[1]);
    expect(checkAvailability(req.start, req.end, NOW, room("C310"), data).decision).toBe("available");
  });

  it("does not mutate the bookings passed in", () => {
    const data = getRoomBookings(fresh(), "C310").reverse();
    const before = structuredClone(data);
    findFreeSlots(room("C310"), data, NOW);
    expect(data).toEqual(before);
  });

  it("suggestedRequest keeps at most 120 minutes (AC2)", () => {
    expect(suggestedRequest({ start: 660, end: 900 })).toEqual({ start: 660, end: 780 });
    expect(suggestedRequest({ start: 555, end: 600 })).toEqual({ start: 555, end: 600 });
  });
});

describe("free slots agree with the existing checker", () => {
  const nows = [0, 480, 540, 547, 600, 615, 900, 1200, 1380];
  const openRooms = rooms.filter((r) => !r.blocked);

  it("every filled-in request is Available for every open room and current time", () => {
    let checked = 0;
    for (const r of openRooms) {
      for (const now of nows) {
        const data = fresh();
        for (const slot of findFreeSlots(r, getRoomBookings(data, r.id), now)) {
          const req = suggestedRequest(slot);
          expect(checkAvailability(req.start, req.end, now, r, data)).toEqual({ decision: "available", reasons: [] });
          // the last 120 minutes of a long slot are free as well (the slot really is free up to its end)
          const tail = { start: Math.max(slot.start, slot.end - 120), end: slot.end };
          expect(checkAvailability(tail.start, tail.end, now, r, data).decision).toBe("available");
          checked += 1;
        }
      }
    }
    expect(checked).toBeGreaterThan(20);
  });

  it("no free slot overlaps a booking and none ends after 23:59", () => {
    for (const r of openRooms) {
      const own = getRoomBookings(fresh(), r.id);
      for (const s of findFreeSlots(r, own, NOW)) {
        expect(s.end).toBeLessThanOrEqual(LAST_MINUTE);
        for (const b of own) expect(s.start < b.end && s.end > b.start).toBe(false);
      }
    }
  });
});
