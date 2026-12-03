import { describe, it, expect } from "vitest";
import { rooms, bookings } from "../data/campus";
import { findViolations, toCheckResult } from "./availability";
import { primaryReasonCode } from "./explain";
import { labelToMinutes } from "./time";
import type { Booking } from "../types";
import {
  AVAILABLE_MESSAGE,
  EXTRA_VECTORS,
  FIXTURE_BOOKINGS,
  NOW_LABEL,
  ROOM_ID,
  VECTORS,
  type Vector,
} from "./contract.vectors";

// Practice work #12: the shared acceptance vectors run against the existing code-based rule engine.
// This file only adds tests; it does not change any booking rule.

const baseRoom = rooms.find((r) => r.id === ROOM_ID);
if (!baseRoom) throw new Error(`unknown room ${ROOM_ID}`);

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value as Record<string, unknown>).forEach(deepFreeze);
  }
  return value;
}

/** The contract: (start, duration, blocked, bookings, now) -> (available, reasonCode, message). */
function run(v: Vector, data: Booking[]) {
  const start = labelToMinutes(v.start);
  const room = { ...baseRoom!, blocked: v.blocked };
  const violations = findViolations(start, start + v.durationMin, labelToMinutes(NOW_LABEL), room, data);
  const result = toCheckResult(violations);
  return {
    available: result.decision === "available",
    reasonCode: primaryReasonCode(violations),
    message: result.reasons.join(" "),
  };
}

describe("Practice 12 contract - fixture matches the app data", () => {
  it("Study Room C has exactly the two fictional bookings of the shared fixture", () => {
    const fromApp = bookings
      .filter((b) => b.roomId === ROOM_ID)
      .map((b) => ({ start: b.start, end: b.end, bookedBy: b.bookedBy }));
    const fromFixture = FIXTURE_BOOKINGS.map((b) => ({
      start: labelToMinutes(b.start),
      end: labelToMinutes(b.end),
      bookedBy: b.bookedBy,
    }));
    expect(fromApp).toEqual(fromFixture);
  });
});

describe("Practice 12 contract - T1 to T7 (required cases)", () => {
  for (const v of VECTORS) {
    it(`${v.id} ${v.ac}: ${v.title}`, () => {
      const out = run(v, structuredClone(bookings));
      expect(out.available).toBe(v.expectAvailable);
      expect(out.reasonCode).toBe(v.expectReason);
      if (v.expectAvailable) {
        expect(out.message).toBe("");
        expect(AVAILABLE_MESSAGE.length).toBeGreaterThan(0);
      } else {
        expect(out.message).toContain(v.expectMessage);
      }
    });
  }
});

describe("Practice 12 contract - extra boundary cases", () => {
  for (const v of EXTRA_VECTORS) {
    it(`${v.id} ${v.ac}: ${v.title}`, () => {
      const out = run(v, structuredClone(bookings));
      expect(out.available).toBe(v.expectAvailable);
      expect(out.reasonCode).toBe(v.expectReason);
    });
  }

  it("X1 AC6: an empty start time gets an understandable message (not a silent 'available')", () => {
    const violations = findViolations(
      labelToMinutes(""),
      labelToMinutes("12:00"),
      labelToMinutes(NOW_LABEL),
      baseRoom!,
      structuredClone(bookings)
    );
    const result = toCheckResult(violations);
    expect(result.decision).toBe("unavailable");
    expect(result.reasons.join(" ")).toContain("must be provided");
  });
});

describe("Practice 12 contract - T8 booking data unchanged after checks", () => {
  it("T8 AC5: all checks run on frozen data and the data is identical afterwards", () => {
    const before = JSON.stringify(bookings);
    const frozen = deepFreeze(structuredClone(bookings));
    // A deep-frozen array makes any in-place write throw in strict mode, so a pass proves no mutation.
    for (const v of [...VECTORS, ...EXTRA_VECTORS]) run(v, frozen);
    expect(JSON.stringify(frozen)).toBe(before);
    expect(JSON.stringify(bookings)).toBe(before);
  });
});
