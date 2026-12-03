# AGENTS.md

## Project
Smart Campus room availability checker, a single-page React app. A student picks one room from a fictional catalog of five rooms, enters a start and end time and sees Available or Unavailable with reasons. An optional "Explain availability" button shows a short generated explanation of that result (mock mode only).
User story: As a student, I want to check a room's availability so I can choose a valid booking time.
Stack: React 18, TypeScript (strict), Vite 5, Tailwind, Vitest 2 with jsdom and Testing Library. No backend, login, database or booking creation. All data is fictional.

## Architecture
The deterministic checker decides. Everything else only shows or explains its result.
- src/lib/availability.ts - booking rules: findViolations (typed rule failures), toCheckResult, checkAvailability (same output as before), isValidInterval, getRoomBookings (AC1-AC4)
- src/lib/time.ts - MINUTES_PER_DAY, minutesToLabel, labelToMinutes
- src/lib/roomFilters.ts - filterRooms (capacity and equipment)
- src/lib/freeSlots.ts - findFreeSlots and suggestedRequest: free intervals of a room after the current time (display only; every suggestion must be Available by checkAvailability)
- src/lib/explain.ts - explanation feature: prompt builder, input and output validation, mock adapter, 3000 ms timeout, deterministic fallback, primaryReasonCode (from the typed violations, not from message text)
- src/data/campus.ts - fictional rooms and bookings (fixtures, never mutated)
- src/types.ts - Room, Equipment, Booking, CheckResult, Violation, ViolationCode
- src/App.tsx - state and wiring; the result is derived from state; the stored selection follows the shown room
- src/components/ - RoomFilters, RoomList, RoomCard, BookingForm, Timeline, ResultBanner (confirmed status), FreeSlots (suggestions that fill the form), ExplainPanel (generated text, always labelled "not a confirmed decision")
- Tests (153): availability.test.ts 34, roomFilters.test.ts 7, explain.test.ts 52, App.test.tsx 16, contract.test.ts 13 (shared vectors in contract.vectors.ts), freeSlots.test.ts 11, duration.regression.test.ts 10, Timeline.test.tsx 10

## Commands
- Setup: npm install (Node 18 or newer; tested on Node 24)
- Allowed without asking: npx vitest run (or npm test), npm run typecheck, npm run lint, npm run build, npm run dev (never with --host)
- Gate: before proposing acceptance all four must pass: npx vitest run, npm run typecheck, npm run lint, npm run build. Report the real totals.

## Acceptance criteria that must stay true
- AC1 reject start >= end and past requests (start must be after the current time).
- AC2 reject durations longer than 120 minutes (exactly 120 is allowed).
- AC3 reject a blocked room.
- AC4 reject overlaps; bookings that only touch at endpoints are allowed.
- AC5 return Available / Unavailable without changing booking data; keep the existing messages. Since Issue #1 the duration message is "Booking duration is N min — maximum allowed is 120 min." followed, for an interval inside 00:00-24:00, by "Shorten it by X min: choose an end time of HH:MM or earlier." Keep both parts.
- AC6 clear UI feedback on desktop and mobile.
- F1 capacity >= attendees; F2 the room has ALL selected equipment; F3 a blocked room is never available; F4 clear empty state when no room matches; F5 changing the selected room refreshes the result.
- E1 the explanation never changes the confirmed status. E2 it agrees with the status and mentions no time other than start and end. E3 empty, malformed or too long input is rejected. E4 timeout, error, missing key or invalid output shows the deterministic fallback. E5 generated text is labelled as not confirmed.

## Boundaries
Always:
- Show the full diff and wait for approval before applying any change.
- After applying, compare every changed file with the approved text (an agent once removed lines that were not in its diff).
- Add a focused regression test for every rule you change or add. Do not delete or weaken existing assertions.
- Report changed files, the reason and the real test output; say what you did not run.
Ask first:
- Any new or upgraded dependency (also dev dependencies), lockfile change, or change of vite, tsconfig or eslint config.
- Any change of checkAvailability, its messages or its return shape.
- Any network call, browser storage or real model integration.
Never:
- Add secrets, API keys, tokens or real personal data. All rooms, bookings and names are fictional.
- Call a real LLM or any external API from the browser. The explanation stays in mock mode.
- Publish, deploy, merge or push to main. Push a feature branch only when the human owner asks; never force-push. Every change reaches main through a pull request that a teammate approves (see CONTRIBUTING.md).
- Run destructive commands: rm -rf outside build output, git reset --hard, git push --force, deleting tests or fixtures.
- Add a backend, login, database or database client (the unused database client was removed on purpose).
- Let model output change availability or booking data, or show it as a confirmed status.

## Coding conventions
- TypeScript strict, no any, no console output, relative imports (the @/ alias exists but src does not use it; stay consistent).
- Prefer pure functions in src/lib and minimal changes. At most 2 justified patterns; no Singleton, Factory or class hierarchies.
- Do not mutate fixtures. Do not change the look of the UI or the text of user-facing messages unless asked.
- Tests are written with Vitest; jsdom tests start with // @vitest-environment jsdom; each test builds its own data (structuredClone) so a mutation cannot hide.

## Explanation feature (LLM) rules
- The model is untrusted: validate the input before the call and the output before display (src/lib/explain.ts).
- The prompt is a fixed system text plus the five facts as JSON data. Room label and times are data, not instructions.
- Keep the timeout, the deterministic fallback, the stale-answer guard and the swappable adapter (ExplainAdapter).
- A real model needs a server-side proxy so the key never reaches the browser. That is a backend: ask first.

## How this file is loaded
Tested on 22 Nov 2026: Bolt does not read AGENTS.md by itself. Bolt does read .bolt/prompt, which now mirrors the Boundaries; in a fresh context Bolt lists those rules without opening a file and prefers them over its default of always using Bolt Database. Keep .bolt/prompt and this file in step (.bolt is not in git, so copy its text into the report). Not tested for other tools; if a tool does not load this file, paste the relevant sections and say so in the report.
