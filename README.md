# Smart Campus Room Availability Checker

Single-page app (React, TypeScript, Vite, Tailwind) for checking whether a campus room is free for a requested time.
All rooms and bookings are fictional. There is no login, backend, database or live API. An optional "Explain availability" button shows a generated explanation in mock mode (no network, no API key).

## Features

- Five fictional rooms, each with an ID, name, capacity, equipment list, blocked status and its own bookings.
- Room filters: number of attendees (F1, capacity >= attendees) and required equipment (F2, the room must have all selected items).
- A blocked room stays in the list but is never reported as available (F3).
- Empty state when no room matches (F4).
- Changing the selected room recalculates a shown result (F5).
- Free slots today: the free intervals of the selected room after the current time; a button fills the form with the slot start and at most 120 minutes. Suggestions only, the checker still decides.
- Explain availability (E1-E5): a short explanation under the result, labelled "not a confirmed decision". The checker decides; the explanation never changes the status; input and output are validated; a timeout (3 s), error, missing key or invalid output shows a deterministic fallback.
- Availability rules AC1-AC6: valid time and start after the current time, at most 120 minutes, blocked room rejected, overlaps rejected but touching endpoints allowed, booking data never changed, clear feedback on desktop and mobile.

## Setup and run

Requirements: Node.js 18 or newer and npm (CI uses Node 22; tested locally on Node 24).

```bash
git clone https://github.com/Kanaagaat/smart-campus-room-checker.git
cd smart-campus-room-checker
npm ci             # exact versions from package-lock.json
npm run dev        # development server, open the printed localhost URL
npm run build      # production build in dist/
npm run preview    # serve the production build
```

## Tests and checks

```bash
npx vitest run     # all tests (same as: npm test)
npm run typecheck  # TypeScript, no emit
npm run lint       # ESLint
```

Test files:

- `src/lib/availability.test.ts` - 34 tests for the booking rules (AC1-AC5, including 120 vs 121 minutes, the duration hint from Issue #1 and touching vs overlapping intervals) and for the typed rule failures (findViolations, toCheckResult).
- `src/lib/roomFilters.test.ts` - 7 tests for the room filters (F1 exact vs insufficient capacity, F2 all equipment, F3, F4 empty result, no mutation).
- `src/lib/explain.test.ts` - 52 tests for the explanation feature (prompt, input and output validation, reason codes, fallback, timeout with fake timers).
- `src/lib/freeSlots.test.ts` - 11 tests for the free slots (examples, blocked room, short gaps, a slot after an off-quarter booking end, no mutation, and a consistency check that every suggested request is Available by `checkAvailability`).
- `src/lib/duration.regression.test.ts` - 10 regression tests for Issue #2 (0, 120 and 121 minutes, overlap, touching intervals, blocked room, booking data unchanged).
- `src/App.test.tsx` - 16 UI integration tests in jsdom with Testing Library (F1-F5, the duration hint in the result banner, 4 for the free slots, fixtures never mutated, confirmed status unchanged after Explain, room switch while waiting, selection follows the shown room).
- `src/components/Timeline.test.tsx` - 10 tests for the schedule table, booking order, empty rooms, candidate rows and timeline labels.
- `src/lib/contract.test.ts` - 13 tests that run the shared test vectors from `src/lib/contract.vectors.ts` (the same cases used for the low-code comparison in Practice 12).

Total: 153 tests.

The `ci` GitHub Actions workflow runs `npm ci`, the tests, typecheck, lint and build on every pull request into `main`.

## Team workflow

Changes go through issue -> branch -> pull request -> teammate review -> green checks -> merge.
`main` is protected. See `CONTRIBUTING.md` for the rules and roles.

## Structure

```
src/
  data/campus.ts            fictional rooms and bookings
  types.ts                  Room, Equipment, Booking, CheckResult, Violation, ViolationCode
  lib/time.ts               MINUTES_PER_DAY, minutesToLabel, labelToMinutes
  lib/availability.ts       findViolations, toCheckResult, checkAvailability (AC1-AC4), isValidInterval, getRoomBookings
  lib/roomFilters.ts        filterRooms (F1, F2), EQUIPMENT_OPTIONS
  lib/freeSlots.ts          findFreeSlots, suggestedRequest (free intervals, display only)
  lib/explain.ts            prompt, validation, mock adapter, timeout, fallback (E1-E5)
  components/RoomFilters.tsx   attendees input and equipment checkboxes
  components/RoomList.tsx      room cards or the empty state (F4)
  components/RoomCard.tsx      one room
  components/BookingForm.tsx   start/end time (TimeField), current time, buttons
  components/Timeline.tsx      bookings of the selected room
  components/FreeSlots.tsx     free slots today with Fill buttons that fill the form (below the result)
  components/ResultBanner.tsx  Available / Unavailable and reasons (the confirmed status)
  components/ExplainPanel.tsx  Explain availability button and the labelled generated text
  App.tsx                   state and wiring; the result is derived from state
```

Rules and commands for AI assistants are in `AGENTS.md` (Bolt does not read it by itself; `.bolt/prompt` mirrors its rules, see the last section of that file).
