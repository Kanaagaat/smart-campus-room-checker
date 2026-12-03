import { describe, it, expect } from "vitest";
import { checkAvailability, findViolations } from "./availability";
import { rooms, bookings } from "../data/campus";
import type { Booking, Room } from "../types";

// Regression tests for Issue #2: the AC2 duration boundary (0 / 120 / 121 minutes)
// together with the neighbouring rules. Assertions use the rule codes from
// findViolations, so a change of the message wording (Issue #1) cannot break them.

// Fixed clock: "now" is 09:00 (540 minutes from midnight).
const NOW = 540;

const room = (id: string): Room => {
  const r = rooms.find((x) => x.id === id);
  if (!r) throw new Error(`unknown room ${id}`);
  return r;
};

// Study Room C (C310): not blocked, bookings 10:00-11:00 (600-660) and 15:00-16:00 (900-960).
const STUDY_ROOM_C = room("C310");
// Computer Lab (B204): blocked, no bookings.
const COMPUTER_LAB = room("B204");

const codes = (start: number, end: number, r: Room, data: Booking[]) =>
  findViolations(start, end, NOW, r, data).map((v) => v.code);

describe("duration regression - Issue #2", () => {
  it("duration 0 (12:00-12:00) is unavailable with invalid_time (AC1/AC2)", () => {
    const data = structuredClone(bookings);
    const result = checkAvailability(720, 720, NOW, STUDY_ROOM_C, data);
    expect(result.decision).toBe("unavailable");
    expect(codes(720, 720, STUDY_ROOM_C, data)).toEqual(["invalid_time"]);
  });

  it("duration 120 (12:00-14:00) is available, no violations (AC2 upper bound)", () => {
    const data = structuredClone(bookings);
    const result = checkAvailability(720, 840, NOW, STUDY_ROOM_C, data);
    expect(result.decision).toBe("available");
    expect(findViolations(720, 840, NOW, STUDY_ROOM_C, data)).toEqual([]);
  });

  it("duration 121 (12:00-14:01) is unavailable with only duration_exceeded (AC2)", () => {
    const data = structuredClone(bookings);
    const result = checkAvailability(720, 841, NOW, STUDY_ROOM_C, data);
    expect(result.decision).toBe("unavailable");
    expect(codes(720, 841, STUDY_ROOM_C, data)).toEqual(["duration_exceeded"]);
    expect(result.reasons[0]).toContain("maximum allowed is 120 min");
  });

  it("overlap (10:30-11:30 in C310 vs booking 10:00-11:00) is unavailable with overlap (AC4)", () => {
    const data = structuredClone(bookings);
    const result = checkAvailability(630, 690, NOW, STUDY_ROOM_C, data);
    expect(result.decision).toBe("unavailable");
    expect(codes(630, 690, STUDY_ROOM_C, data)).toEqual(["overlap"]);
  });

  it("adjacent (11:00-12:00 touches 10:00-11:00) is available (AC4 touching endpoints)", () => {
    const data = structuredClone(bookings);
    const result = checkAvailability(660, 720, NOW, STUDY_ROOM_C, data);
    expect(result.decision).toBe("available");
    expect(findViolations(660, 720, NOW, STUDY_ROOM_C, data)).toEqual([]);
  });

  it("overlap with the second booking (15:30-16:30 vs 15:00-16:00) is unavailable with overlap (AC4)", () => {
    const data = structuredClone(bookings);
    const result = checkAvailability(930, 990, NOW, STUDY_ROOM_C, data);
    expect(result.decision).toBe("unavailable");
    expect(codes(930, 990, STUDY_ROOM_C, data)).toEqual(["overlap"]);
  });

  it("adjacent on the other side (09:30-10:00 ends where 10:00-11:00 starts) is available (AC4)", () => {
    const data = structuredClone(bookings);
    const result = checkAvailability(570, 600, NOW, STUDY_ROOM_C, data);
    expect(result.decision).toBe("available");
    expect(findViolations(570, 600, NOW, STUDY_ROOM_C, data)).toEqual([]);
  });

  it("blocked room (B204, 12:00-13:00) is unavailable with only blocked (AC3)", () => {
    const data = structuredClone(bookings);
    const result = checkAvailability(720, 780, NOW, COMPUTER_LAB, data);
    expect(result.decision).toBe("unavailable");
    expect(codes(720, 780, COMPUTER_LAB, data)).toEqual(["blocked"]);
  });

  it("bookings data is unchanged after running all cases above (AC5 no mutation)", () => {
    const data = structuredClone(bookings);
    const before = structuredClone(data);

    checkAvailability(720, 720, NOW, STUDY_ROOM_C, data);
    checkAvailability(720, 840, NOW, STUDY_ROOM_C, data);
    checkAvailability(720, 841, NOW, STUDY_ROOM_C, data);
    checkAvailability(630, 690, NOW, STUDY_ROOM_C, data);
    checkAvailability(660, 720, NOW, STUDY_ROOM_C, data);
    checkAvailability(720, 780, NOW, COMPUTER_LAB, data);
    checkAvailability(930, 990, NOW, STUDY_ROOM_C, data);
    checkAvailability(570, 600, NOW, STUDY_ROOM_C, data);

    expect(data).toEqual(before);
  });

  it("the shared bookings fixture is unchanged after checks run on it directly (AC5 no mutation)", () => {
    const before = structuredClone(bookings);

    checkAvailability(630, 690, NOW, STUDY_ROOM_C, bookings);
    checkAvailability(930, 990, NOW, STUDY_ROOM_C, bookings);
    findViolations(720, 841, NOW, STUDY_ROOM_C, bookings);

    expect(bookings).toEqual(before);
  });
});
