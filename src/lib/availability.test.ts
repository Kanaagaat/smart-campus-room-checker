import { describe, it, expect } from "vitest";
import { checkAvailability, findViolations, isValidInterval, toCheckResult } from "./availability";
import { rooms, bookings } from "../data/campus";
import type { Booking, Room } from "../types";

// Fixed clock: "now" is 09:00 (540 minutes from midnight).
const NOW = 540;

// Every test gets its own copy of the fixture, so one test cannot hide
// a mutation made by another test.
const fresh = () => structuredClone(bookings);

const room = (id: string): Room => {
  const r = rooms.find((x) => x.id === id);
  if (!r) throw new Error(`unknown room ${id}`);
  return r;
};

// Study Room C (C310) has bookings 10:00-11:00 (600-660) and 15:00-16:00 (900-960).
const STUDY_ROOM_C = room("C310");
const COMPUTER_LAB = room("B204"); // blocked

describe("checkAvailability - AC1 to AC5", () => {
  it("T01 AC1: rejects a request in the past (08:00-08:30, now 09:00)", () => {
    const r = checkAvailability(480, 510, NOW, STUDY_ROOM_C, fresh());
    expect(r.decision).toBe("unavailable");
  });

  it("T02 AC1: rejects a request that starts exactly now (09:00-09:30)", () => {
    const r = checkAvailability(540, 570, NOW, STUDY_ROOM_C, fresh());
    expect(r.decision).toBe("unavailable");
  });

  it("T03 AC1: rejects a reversed interval (12:00-11:00)", () => {
    const r = checkAvailability(720, 660, NOW, STUDY_ROOM_C, fresh());
    expect(r.decision).toBe("unavailable");
  });

  it("T04 AC1: rejects a zero-length interval (12:00-12:00)", () => {
    const r = checkAvailability(720, 720, NOW, STUDY_ROOM_C, fresh());
    expect(r.decision).toBe("unavailable");
  });

  it("T05 AC2: accepts exactly 120 minutes (12:00-14:00)", () => {
    const r = checkAvailability(720, 840, NOW, STUDY_ROOM_C, fresh());
    expect(r).toEqual({ decision: "available", reasons: [] });
  });

  it("T06 AC2: rejects 121 minutes (12:00-14:01)", () => {
    const r = checkAvailability(720, 841, NOW, STUDY_ROOM_C, fresh());
    expect(r.decision).toBe("unavailable");
  });

  it("T07 AC3: rejects a blocked room (Computer Lab, 11:00-12:00)", () => {
    const r = checkAvailability(660, 720, NOW, COMPUTER_LAB, fresh());
    expect(r.decision).toBe("unavailable");
  });

  it("T08 AC4: rejects an overlap (10:30-11:30 vs booking 10:00-11:00)", () => {
    const r = checkAvailability(630, 690, NOW, STUDY_ROOM_C, fresh());
    expect(r.decision).toBe("unavailable");
  });

  it("T09 AC4: accepts a request that ends where a booking starts (09:30-10:00)", () => {
    const r = checkAvailability(570, 600, NOW, STUDY_ROOM_C, fresh());
    expect(r).toEqual({ decision: "available", reasons: [] });
  });

  it("T10 AC4: accepts a request that starts where a booking ends (11:00-12:00)", () => {
    const r = checkAvailability(660, 720, NOW, STUDY_ROOM_C, fresh());
    expect(r).toEqual({ decision: "available", reasons: [] });
  });

  it("T11 AC4: a booking in another room is not a conflict (Lecture Hall A, 10:30-11:30)", () => {
    const r = checkAvailability(630, 690, NOW, room("A101"), fresh());
    expect(r.decision).toBe("available");
  });

  it("T12 AC5: does not change the bookings array (order and values)", () => {
    const data = fresh();
    const before = structuredClone(data);
    checkAvailability(630, 690, NOW, STUDY_ROOM_C, data);
    checkAvailability(660, 720, NOW, room("D105"), data);
    expect(data).toEqual(before);
  });

  it("T13 input guard: rejects an empty time field (NaN)", () => {
    const r = checkAvailability(Number.NaN, 720, NOW, STUDY_ROOM_C, fresh());
    expect(r.decision).toBe("unavailable");
  });

  it("T14 AC5: works with a read-only (frozen) bookings array", () => {
    const data = Object.freeze(fresh());
    expect(() => checkAvailability(630, 690, NOW, STUDY_ROOM_C, data as Booking[])).not.toThrow();
    expect(checkAvailability(630, 690, NOW, STUDY_ROOM_C, data as Booking[]).decision).toBe("unavailable");
  });

  // AC4 boundary tests added after the AI diagnosis of BUG-A (both answers proposed them).
  it("T15 AC4: rejects a 1-minute overlap at the start of a booking (09:30-10:01)", () => {
    const r = checkAvailability(570, 601, NOW, STUDY_ROOM_C, fresh());
    expect(r.decision).toBe("unavailable");
  });

  it("T16 AC4: rejects a 1-minute overlap at the end of a booking (10:59-12:00)", () => {
    const r = checkAvailability(659, 720, NOW, STUDY_ROOM_C, fresh());
    expect(r.decision).toBe("unavailable");
  });

  it("T17 AC4: accepts a request ending where the 15:00 booking starts (14:00-15:00)", () => {
    const r = checkAvailability(840, 900, NOW, STUDY_ROOM_C, fresh());
    expect(r).toEqual({ decision: "available", reasons: [] });
  });

  it("T18 AC4: accepts a request starting where the 15:00 booking ends (16:00-17:00)", () => {
    const r = checkAvailability(960, 1020, NOW, STUDY_ROOM_C, fresh());
    expect(r).toEqual({ decision: "available", reasons: [] });
  });
});

describe("checkAvailability - reasons and fixture integrity", () => {
  it("AC1 past time: a request before now returns the current-time reason (08:00-08:30, now 09:00)", () => {
    const r = checkAvailability(480, 510, NOW, STUDY_ROOM_C, fresh());
    expect(r).toEqual({
      decision: "unavailable",
      reasons: ["Start time must be after the current time (09:00)."],
    });
  });

  it("AC1 reversed interval: start after end returns only the ordering reason (12:00-11:00)", () => {
    const r = checkAvailability(720, 660, NOW, STUDY_ROOM_C, fresh());
    expect(r).toEqual({
      decision: "unavailable",
      reasons: ["Start time must be before end time."],
    });
  });

  it("AC2 121 minutes: returns the duration reason (12:00-14:01)", () => {
    const r = checkAvailability(720, 841, NOW, STUDY_ROOM_C, fresh());
    expect(r).toEqual({
      decision: "unavailable",
      reasons: [
        "Booking duration is 121 min — maximum allowed is 120 min. Shorten it by 1 min: choose an end time of 14:00 or earlier.",
      ],
    });
  });

  it("Issue #1: the duration hint gives the over-limit minutes and the latest allowed end (21:00-23:59)", () => {
    const r = checkAvailability(1260, 1439, NOW, STUDY_ROOM_C, fresh());
    expect(r.decision).toBe("unavailable");
    expect(r.reasons).toHaveLength(1);
    // Only the calculated parts are locked here; the exact wording is locked by the 121-minute test.
    expect(r.reasons[0]).toMatch(/^Booking duration is 179 min — maximum allowed is 120 min\./);
    expect(r.reasons[0]).toContain("59 min");
    expect(r.reasons[0]).toContain("23:00");
  });

  it("Issue #1 review: an interval past 24:00 keeps the rule sentence but gets no hint (22:00-24:01, direct call)", () => {
    const r = checkAvailability(1320, 1441, NOW, STUDY_ROOM_C, fresh());
    expect(r).toEqual({
      decision: "unavailable",
      reasons: ["End time cannot exceed 24:00 (1440 min).", "Booking duration is 121 min — maximum allowed is 120 min."],
    });
  });

  it("Issue #1 review: a negative start gets no garbled hint time (direct call)", () => {
    const r = checkAvailability(-200, -50, NOW, STUDY_ROOM_C, fresh());
    expect(r.reasons).toContain("Booking duration is 150 min — maximum allowed is 120 min.");
    expect(r.reasons.join(" ")).not.toMatch(/Shorten|-\d+:/);
  });

  it("Issue #1: the suggested end time passes AC2 (12:00-14:00 is available)", () => {
    expect(checkAvailability(720, 840, NOW, STUDY_ROOM_C, fresh()).decision).toBe("available");
  });

  it("AC3 blocked room: returns the blocked reason naming the room (Computer Lab, 11:00-12:00)", () => {
    const r = checkAvailability(660, 720, NOW, COMPUTER_LAB, fresh());
    expect(r).toEqual({
      decision: "unavailable",
      reasons: ["“Computer Lab” is currently blocked and cannot be booked."],
    });
  });

  it("AC4 overlap: returns the conflicting booking with its time and booker (10:30-11:30)", () => {
    const r = checkAvailability(630, 690, NOW, STUDY_ROOM_C, fresh());
    expect(r).toEqual({
      decision: "unavailable",
      reasons: ["Overlaps existing booking(s): 10:00–11:00 (Study Group J)."],
    });
  });

  it("AC4 touching endpoints: a request ending exactly at a booking start has no reasons (09:30-10:00)", () => {
    const r = checkAvailability(570, 600, NOW, STUDY_ROOM_C, fresh());
    expect(r.reasons).toEqual([]);
  });

  it("AC5 fixtures: checks against the shared bookings and rooms data leave them unchanged", () => {
    const bookingsBefore = structuredClone(bookings);
    const roomsBefore = structuredClone(rooms);
    checkAvailability(630, 690, NOW, STUDY_ROOM_C, bookings);
    checkAvailability(660, 720, NOW, COMPUTER_LAB, bookings);
    checkAvailability(720, 841, NOW, STUDY_ROOM_C, bookings);
    expect(bookings).toEqual(bookingsBefore);
    expect(rooms).toEqual(roomsBefore);
  });

  it("isValidInterval accepts 0 to 1440 and rejects NaN, reversed, empty, negative and past-midnight intervals", () => {
    expect(isValidInterval(0, 1440)).toBe(true);
    expect(isValidInterval(540, 600)).toBe(true);
    expect(isValidInterval(Number.NaN, 600)).toBe(false);
    expect(isValidInterval(660, 600)).toBe(false);
    expect(isValidInterval(600, 600)).toBe(false);
    expect(isValidInterval(-1, 60)).toBe(false);
    expect(isValidInterval(0, 1441)).toBe(false);
  });
});


describe("findViolations and toCheckResult - typed rule failures", () => {
  const SEMINAR_ROOM = room("D105"); // bookings 08:00-09:00 and 14:00-15:00

  it("T27 returns one typed violation per failed rule, in rule order (150 min and overlap)", () => {
    const v = findViolations(720, 870, NOW, SEMINAR_ROOM, fresh()); // 12:00-14:30
    expect(v.map((x) => x.code)).toEqual(["duration_exceeded", "overlap"]);
  });

  it("T28 checkAvailability equals toCheckResult(findViolations(...)) for available, blocked and overlapping requests", () => {
    const cases: [Room, number, number][] = [
      [STUDY_ROOM_C, 720, 780],
      [COMPUTER_LAB, 660, 720],
      [STUDY_ROOM_C, 630, 690],
    ];
    for (const [r, s, e] of cases) {
      expect(checkAvailability(s, e, NOW, r, fresh())).toEqual(
        toCheckResult(findViolations(s, e, NOW, r, fresh()))
      );
    }
  });

  it("T29 NaN input gives the single invalid_time violation with the existing message", () => {
    expect(findViolations(NaN, 660, NOW, STUDY_ROOM_C, fresh())).toEqual([
      { code: "invalid_time", message: "Start and end times must be provided." },
    ]);
  });

  it("T30 findViolations does not change the bookings or the rooms", () => {
    const data = fresh();
    const before = structuredClone(data);
    findViolations(630, 690, NOW, STUDY_ROOM_C, data);
    expect(data).toEqual(before);
  });
});
