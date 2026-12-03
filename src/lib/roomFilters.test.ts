import { describe, it, expect } from "vitest";
import { filterRooms } from "./roomFilters";
import { checkAvailability } from "./availability";
import { rooms, bookings } from "../data/campus";

const ids = (list: { id: string }[]) => list.map((r) => r.id);

describe("filterRooms - capacity (F1)", () => {
  it("keeps a room whose capacity equals the attendee count (12 attendees keeps C310)", () => {
    expect(ids(filterRooms(rooms, { attendees: 12, equipment: [] }))).toContain("C310");
  });

  it("excludes a room one seat too small (13 attendees removes C310)", () => {
    expect(ids(filterRooms(rooms, { attendees: 13, equipment: [] }))).not.toContain("C310");
  });
});

describe("filterRooms - equipment (F2)", () => {
  it("returns only rooms with ALL selected items (Projector + Video conferencing gives A101 and E220)", () => {
    const result = filterRooms(rooms, {
      attendees: 1,
      equipment: ["Projector", "Video conferencing"],
    });
    expect(ids(result)).toEqual(["A101", "E220"]);
  });
});

describe("filterRooms - no match and blocked rooms", () => {
  it("returns an empty list when no room matches", () => {
    const result = filterRooms(rooms, {
      attendees: 1,
      equipment: ["Computers", "Video conferencing"],
    });
    expect(result).toEqual([]);
  });

  it("keeps a blocked room that matches (Computer Lab B204 stays in the result)", () => {
    const result = filterRooms(rooms, { attendees: 10, equipment: ["Computers"] });
    expect(ids(result)).toEqual(["B204"]);
    expect(result[0].blocked).toBe(true);
  });
});

describe("filterRooms - blocked rooms and availability (F3)", () => {
  it("a blocked room kept by filterRooms is still reported unavailable by checkAvailability", () => {
    const kept = filterRooms(rooms, { attendees: 10, equipment: ["Computers"] });
    expect(kept.map((r) => r.id)).toEqual(["B204"]);
    const r = checkAvailability(660, 720, 540, kept[0], bookings);
    expect(r.decision).toBe("unavailable");
  });
});

describe("filterRooms - input is not changed", () => {
  it("leaves the rooms array and its entries unchanged", () => {
    const input = structuredClone(rooms);
    const before = structuredClone(input);
    filterRooms(input, { attendees: 12, equipment: ["Whiteboard"] });
    expect(input).toEqual(before);
  });
});
