// @vitest-environment jsdom
import { afterEach, describe, it, expect } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import Timeline from "./Timeline";
import type { Booking } from "../types";

afterEach(cleanup);

// Study Room C bookings, given out of order on purpose.
const roomBookings = (): Booking[] => [
  { id: "bk4", roomId: "C310", start: 900, end: 960, bookedBy: "Book Club" },
  { id: "bk3", roomId: "C310", start: 600, end: 660, bookedBy: "Study Group J" },
];

/** Body rows of the schedule table as [time, booked by]. */
const tableRows = () => {
  const table = screen.getByRole("table", { name: "Bookings for the selected room" });
  const [, ...body] = within(table).getAllByRole("row");
  return body.map((row) =>
    within(row)
      .getAllByRole("cell")
      .map((cell) => cell.textContent)
  );
};

describe("Timeline - Today's Schedule table (Issue #5)", () => {
  it("lists bookings sorted by start time with full times and names", () => {
    render(<Timeline bookings={roomBookings()} candidateStart={null} candidateEnd={null} />);

    expect(tableRows()).toEqual([
      ["10:00–11:00", "Study Group J"],
      ["15:00–16:00", "Book Club"],
    ]);
    expect(screen.getByRole("columnheader", { name: "Time" })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Booked by" })).toBeTruthy();
  });

  it("puts the candidate 12:00–14:01 as 'Your request' between the two bookings", () => {
    render(<Timeline bookings={roomBookings()} candidateStart={720} candidateEnd={841} />);

    expect(tableRows()).toEqual([
      ["10:00–11:00", "Study Group J"],
      ["12:00–14:01", "Your request"],
      ["15:00–16:00", "Book Club"],
    ]);
  });

  it("does not add a candidate row for an invalid interval (end before start)", () => {
    render(<Timeline bookings={roomBookings()} candidateStart={720} candidateEnd={700} />);

    expect(tableRows()).toEqual([
      ["10:00–11:00", "Study Group J"],
      ["15:00–16:00", "Book Club"],
    ]);
  });

  it("shows 'No bookings today' for no bookings and no candidate", () => {
    render(<Timeline bookings={[]} candidateStart={null} candidateEnd={null} />);

    expect(tableRows()).toEqual([["No bookings today"]]);
  });

  it("does not mutate the bookings array passed in", () => {
    const input = roomBookings();
    const before = structuredClone(input);

    render(<Timeline bookings={input} candidateStart={720} candidateEnd={841} />);

    expect(input).toEqual(before);
  });

  it("shows working hours 07:00–22:00 and widens to whole hours for an early booking", () => {
    const { container, rerender } = render(
      <Timeline bookings={roomBookings()} candidateStart={null} candidateEnd={null} />
    );
    expect(container.textContent).toContain("07:00");
    expect(container.textContent).toContain("22:00");
    expect(container.textContent).not.toContain("05:00");

    const early: Booking = { id: "x1", roomId: "C310", start: 330, end: 390, bookedBy: "Early Club" };
    rerender(<Timeline bookings={[early]} candidateStart={null} candidateEnd={null} />);
    expect(container.textContent).toContain("05:00");
  });

  it("does not show an availability decision", () => {
    render(<Timeline bookings={roomBookings()} candidateStart={720} candidateEnd={841} />);

    expect(screen.queryByText(/unavailable|available/i)).toBeNull();
  });
});
