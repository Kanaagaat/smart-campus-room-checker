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

/** Hour labels under the bar, in DOM order. */
const allTickLabels = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>("span.tabular-nums"));

const tickLabel = (container: HTMLElement, text: string) => {
  const el = allTickLabels(container).find((s) => s.textContent === text);
  if (!el) throw new Error(`no tick label ${text}`);
  return el;
};

/** Labels shown on one breakpoint: "block" = phone, "sm:block", "lg:block". */
const tickLabels = (container: HTMLElement, cls: string) =>
  allTickLabels(container)
    .filter((s) => s.className.split(" ").includes(cls))
    .map((s) => s.textContent);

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

  it("keeps 'No bookings today' next to 'Your request' for a room without bookings", () => {
    render(<Timeline bookings={[]} candidateStart={720} candidateEnd={841} />);

    expect(tableRows()).toEqual([["No bookings today"], ["12:00–14:01", "Your request"]]);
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

  it("keeps the default 07:00–22:00 tick labels: every 3 h on a phone, every hour from sm, every 3 h from lg", () => {
    const { container } = render(
      <Timeline bookings={roomBookings()} candidateStart={720} candidateEnd={841} />
    );

    expect(tickLabels(container, "block")).toEqual(["07:00", "10:00", "13:00", "16:00", "19:00", "22:00"]);
    expect(tickLabels(container, "sm:block")).toEqual(
      Array.from({ length: 16 }, (_, i) => `${String(7 + i).padStart(2, "0")}:00`)
    );
    expect(tickLabels(container, "lg:block")).toEqual(["07:00", "10:00", "13:00", "16:00", "19:00", "22:00"]);
  });

  it("does not put a tick label less than one step before the last one (window 06:00–23:00)", () => {
    // Study Room C with a request 06:30–22:30 widens the window to 06:00–23:00.
    const { container } = render(
      <Timeline bookings={roomBookings()} candidateStart={390} candidateEnd={1350} />
    );

    const label22 = tickLabel(container, "22:00");
    expect(label22.className).toContain("hidden");
    expect(label22.className).toContain("sm:hidden");
    expect(label22.className).toContain("lg:hidden");
    expect(tickLabel(container, "23:00").className).toContain("sm:block");

    // Gap before the last label is at least one full step on every breakpoint.
    expect(tickLabels(container, "block")).toEqual(["06:00", "09:00", "12:00", "15:00", "18:00", "23:00"]);
    expect(tickLabels(container, "sm:block").slice(-2)).toEqual(["20:00", "23:00"]);
    expect(tickLabels(container, "lg:block").slice(-2)).toEqual(["18:00", "23:00"]);
  });

  it("does not show an availability decision", () => {
    render(<Timeline bookings={roomBookings()} candidateStart={720} candidateEnd={841} />);

    expect(screen.queryByText(/unavailable|available/i)).toBeNull();
  });
});
