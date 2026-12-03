// @vitest-environment jsdom
import { afterEach, describe, it, expect, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "./App";
import { rooms, bookings } from "./data/campus";

afterEach(cleanup);

const attendeesInput = () => screen.getByLabelText("Attendees");
const startInput = () => screen.getByLabelText("Start time");
const checkButton = () =>
  screen.getByRole("button", { name: "Check Availability" }) as HTMLButtonElement;
const roomHeading = (name: string) => screen.getByRole("heading", { name });

describe("App - requirements and room list", () => {
  it("F4: shows the empty state and disables Check Availability when no room matches", () => {
    render(<App />);
    fireEvent.change(attendeesInput(), { target: { value: "200" } });

    expect(screen.getByText(/No rooms match your requirements/)).toBeTruthy();
    expect(checkButton().disabled).toBe(true);
  });

  it("F1 and F2: attendees 13 plus Video conferencing shows only Lecture Hall A and Media Studio", () => {
    render(<App />);
    fireEvent.change(attendeesInput(), { target: { value: "13" } });
    fireEvent.click(screen.getByLabelText("Video conferencing"));

    expect(roomHeading("Lecture Hall A")).toBeTruthy();
    expect(roomHeading("Media Studio")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Study Room C" })).toBeNull();
  });
});

describe("App - availability checks", () => {
  it("F5: changing the selected room recomputes the shown result without pressing Check again", () => {
    render(<App />);
    fireEvent.click(checkButton());
    expect(screen.getByText("Available")).toBeTruthy();

    fireEvent.click(roomHeading("Study Room C"));

    expect(screen.getByText("Unavailable")).toBeTruthy();
    expect(
      screen.getByText("Overlaps existing booking(s): 10:00–11:00 (Study Group J).")
    ).toBeTruthy();
  });

  it("F3: a blocked Computer Lab can be selected and is reported unavailable with its message", () => {
    render(<App />);
    fireEvent.click(roomHeading("Computer Lab"));
    fireEvent.click(checkButton());

    expect(screen.getByText("Unavailable")).toBeTruthy();
    expect(
      screen.getByText("“Computer Lab” is currently blocked and cannot be booked.")
    ).toBeTruthy();
  });

  it("changing the start time after a check hides the result", () => {
    render(<App />);
    fireEvent.click(checkButton());
    expect(screen.getByText("Available")).toBeTruthy();

    fireEvent.change(startInput(), { target: { value: "12:00" } });

    expect(screen.queryByText("Available")).toBeNull();
    expect(screen.queryByText("Unavailable")).toBeNull();
  });

  it("R10: fixtures (rooms and bookings) are never mutated across availability checks", () => {
    const roomsSnapshot = structuredClone(rooms);
    const bookingsSnapshot = structuredClone(bookings);

    render(<App />);
    fireEvent.click(checkButton());
    expect(screen.getByText("Available")).toBeTruthy();

    fireEvent.click(roomHeading("Study Room C"));
    expect(screen.getByText("Unavailable")).toBeTruthy();

    fireEvent.click(checkButton());

    expect(rooms).toEqual(roomsSnapshot);
    expect(bookings).toEqual(bookingsSnapshot);
  });
});

describe("App - explain availability", () => {
  it("the confirmed Available decision never changes after explaining", async () => {
    render(<App />);
    fireEvent.click(checkButton());
    expect(screen.getByText("Available")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Explain availability/i }));

    await waitFor(() =>
      expect(screen.getByText("Generated explanation")).toBeTruthy()
    );

    // The confirmed status is unchanged and remains the only status shown.
    expect(screen.getByText("Available")).toBeTruthy();
    expect(screen.getByText(/not a confirmed decision/i)).toBeTruthy();
  });

  it("the confirmed Unavailable decision never changes after explaining", async () => {
    render(<App />);
    fireEvent.click(roomHeading("Study Room C"));
    fireEvent.click(checkButton());
    expect(screen.getByText("Unavailable")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Explain availability/i }));

    await waitFor(() =>
      expect(screen.getByText("Generated explanation")).toBeTruthy()
    );

    expect(screen.getByText("Unavailable")).toBeTruthy();
  });
});

describe("App - explain race with room switch", () => {
  it("switching the room while an explanation is loading never shows the old room's explanation", async () => {
    vi.useFakeTimers();
    try {
      render(<App />);
      fireEvent.click(checkButton());
      expect(screen.getByText("Available")).toBeTruthy();

      fireEvent.change(screen.getByLabelText("Mock response"), {
        target: { value: "timeout" },
      });
      fireEvent.click(screen.getByRole("button", { name: /Explain availability/i }));
      fireEvent.click(roomHeading("Study Room C"));
      await vi.advanceTimersByTimeAsync(3500);
      expect(screen.queryByText("Generated explanation")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("App - selection follows the shown room (RR-01)", () => {
  const selectedName = () =>
    (screen.getByText("Selected:").parentElement?.textContent ?? "").match(/Selected:\s*(.+?) \(/)?.[1];

  it("RR-01: when a filter hides the selected room, widening the filter does not switch back", () => {
    render(<App />);
    fireEvent.click(roomHeading("Study Room C"));
    expect(selectedName()).toBe("Study Room C");

    fireEvent.change(attendeesInput(), { target: { value: "13" } }); // Study Room C holds 12
    expect(selectedName()).toBe("Lecture Hall A");

    fireEvent.change(attendeesInput(), { target: { value: "1" } });
    expect(selectedName()).toBe("Lecture Hall A");
  });

  it("RR-01: the hidden room can be chosen again by clicking it", () => {
    render(<App />);
    fireEvent.click(roomHeading("Study Room C"));
    fireEvent.change(attendeesInput(), { target: { value: "13" } });
    fireEvent.change(attendeesInput(), { target: { value: "1" } });

    fireEvent.click(roomHeading("Study Room C"));
    expect(selectedName()).toBe("Study Room C");
  });
});

describe("App - duration feedback (Issue #1)", () => {
  it("12:00-14:01 in Study Room C shows the rule sentence and the 14:00 hint in the result banner", () => {
    render(<App />);
    fireEvent.click(roomHeading("Study Room C"));
    fireEvent.change(startInput(), { target: { value: "12:00" } });
    fireEvent.change(screen.getByLabelText("End time"), { target: { value: "14:01" } });
    fireEvent.click(checkButton());

    expect(screen.getByText("Unavailable")).toBeTruthy();
    expect(
      screen.getByText(
        "Booking duration is 121 min — maximum allowed is 120 min. Shorten it by 1 min: choose an end time of 14:00 or earlier."
      )
    ).toBeTruthy();
  });
});

describe("App - free slots (Issue #6)", () => {
  it("Study Room C at 09:00 lists three free slots; Fill 11:00–13:00 fills the form and Check gives Available", () => {
    render(<App />);
    fireEvent.click(roomHeading("Study Room C"));

    expect(screen.getByText("09:15–10:00")).toBeTruthy();
    expect(screen.getByText("11:00–15:00")).toBeTruthy();
    expect(screen.getByText("16:00–23:59")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Fill 11:00–13:00" }));
    expect((startInput() as HTMLInputElement).value).toBe("11:00");
    expect((screen.getByLabelText("End time") as HTMLInputElement).value).toBe("13:00");

    fireEvent.click(checkButton());
    expect(screen.getByText("Available")).toBeTruthy();
  });

  it("the result banner comes before the free slots card, so it stays in view after Check", () => {
    render(<App />);
    fireEvent.click(roomHeading("Study Room C"));
    fireEvent.click(screen.getByRole("button", { name: "Fill 11:00–13:00" }));
    fireEvent.click(checkButton());

    const banner = screen.getByText("Available");
    const card = screen.getByRole("region", { name: /free slots today/i });
    expect(banner.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("a blocked room shows no slots and the result is still decided by the checker", () => {
    render(<App />);
    fireEvent.click(roomHeading("Computer Lab"));
    expect(screen.getByText("No free slots: this room is blocked.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Fill / })).toBeNull();

    fireEvent.click(checkButton());
    expect(screen.getByText("Unavailable")).toBeTruthy();
  });

  it("picking a slot does not change booking data", () => {
    const before = structuredClone(bookings);
    render(<App />);
    fireEvent.click(roomHeading("Study Room C"));
    fireEvent.click(screen.getByRole("button", { name: "Fill 16:00–18:00" }));
    fireEvent.click(checkButton());
    expect(bookings).toEqual(before);
  });
});
