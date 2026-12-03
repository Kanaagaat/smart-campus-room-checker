# AI-agent review log — PR #4 "Improve feedback for durations over 120 minutes (#1)"

- Repository: Kanaagaat/smart-campus-room-checker, branch `fix/duration-feedback` at d51c573, base `main` at 37a4a4d
- Date: 3 Dec 2026
- Tool: Claude Code (desktop app), model Claude Opus 5.5
- Mode: **read-only**. Pass 1 was the built-in `code-review` skill at effort `high` on `gh pr diff 4` without `--fix` or `--comment` (no edits, nothing posted). Pass 2 added three reviewer roles (security, performance, tests). Every claim was then checked by running code; mutations were applied one at a time to a local copy and reverted (`git status` clean afterwards).
- Independence: the reviewer is the same AI family that wrote the change, so it is not an independent reviewer. That is why every finding below is backed by a reproduction, and why the human review by a teammate is still required.

## Classification used
- **Confirmed** — reproduced by running the code or a test; evidence attached.
- **Unverified** — plausible, not checked yet; says how to check.
- **Unsupported** — the claim was checked and is wrong.

Severity: High (wrong decision or data change), Medium (real gap that can let a regression in), Low (wording, docs, unreachable from the UI).

## Findings

| ID | Role | File:line | Finding | Severity | Class | Evidence |
|---|---|---|---|---|---|---|
| F1 | Tests/UX | src/lib/availability.ts:71 | The hint can suggest an end time that still fails for another reason. For 14:30-16:31 it says "choose an end time of 16:30 or earlier", but 14:30-16:30 still overlaps 15:00-16:00. | Low | Confirmed | verify-branch.txt: 14:30-16:30 → unavailable, "Overlaps existing booking(s): 15:00–16:00 (Book Club)." The overlap reason is shown next to the hint, so the student is not misled about the decision, only about the fix. |
| F2 | Tests | src/lib/availability.ts:71 | When the 24:00 cap is used the hint says "24:00 or earlier", which a time input cannot hold. | Low | Confirmed (not reachable from the UI) | Direct call 23:00-26:40 → "... choose an end time of 24:00 or earlier." The UI end field cannot exceed 23:59, so start + 120 never passes 24:00 from the form. |
| F3 | Security/robustness | src/lib/availability.ts:76 | A start far below 0 prints a garbled time "-2:-20". | Low | Confirmed (not reachable from the UI) | Direct call -200..-50 → "choose an end time of -2:-20 or earlier." An `invalid_time` reason is also returned; the time input cannot produce negative minutes. |
| F4 | Tests | src/lib/availability.test.ts:147 | The 24:00 cap (`Math.min`) has no test, and no UI test asserts the new text. | Medium | Confirmed | Mutation M1 (remove the cap) → **110 passed**: the change survives. M2-M6 are caught (see table below). |
| F5 | Maintainability | AGENTS.md:30, README.md:45 | Docs contradict the change: AGENTS.md AC5 says "keep the existing messages", README still says "Total: 108 tests" (the branch has 110). An agent reading AGENTS.md could revert the new text. | Low | Confirmed | security-docs.txt, section F5. |
| F6 | Maintainability | src/lib/explain.ts:221 | Two different instructions for the same problem: banner "choose an end time of 14:00 or earlier", Explain fallback "Shorten the request to at most 120 minutes". The Practice 12 Appsmith copy still has the old text, so code-based and low-code outputs differ now. | Low | Confirmed | security-docs.txt, section F6 (explain.ts:221 and Appsmith-RoomRules.txt). |
| S1 | Security | src/components/ResultBanner.tsx:54 | Claim: the longer message could open an XSS path. | — | **Unsupported** | The reason is rendered as a React text node `<span>{reason}</span>`; `src` has no `dangerouslySetInnerHTML`, `innerHTML` or `eval`; the hint is built only from numbers. |
| S2 | Security | src/lib/explain.ts | Claim: the hint names a third time (14:00), which breaks rule E2 ("the explanation mentions no time other than start and end"). | — | **Unsupported** | E2 is about the generated explanation. `explain.ts` never reads `reasons` or `message`; it uses the reason code (`["duration_exceeded"]`). |
| S3 | Security | whole diff | Secrets, new dependencies, new permissions or network calls. | — | No finding | Diff touches 2 files; 0 lines in package.json/lockfile; no secret-like strings added. |
| P1 | Performance | src/lib/availability.ts:72-77 | The hint adds work to every failing check. | Low | Confirmed, negligible | 200 000 calls: main 24-25 ms, branch 32-33 ms, i.e. about +0.04 µs per call. |
| P2 | Performance | src/App.tsx:54 | Claim: the hint is recomputed on every render. | — | **Unsupported** | `findViolations` runs inside `useMemo` with deps `[checked, selectedRoom, candidateStart, candidateEnd, currentTime]`. |
| U1 | UX | src/components/ResultBanner.tsx | The longer message on a 390 px phone may wrap into many lines. | Low | **Unverified** | Not measured on this branch. Check: Playwright at 390 px, Study Room C 12:00-14:01, count lines and check horizontal scroll. |

## Mutation testing (tests role)

Each mutation was applied alone to `src/lib/availability.ts`, `npx vitest run` was executed, and the file was restored.

| Mutation | Result | Caught? |
|---|---|---|
| M1 remove the 24:00 cap | 110 passed | **No** (F4) |
| M2 latest end off by one | 2 failed | Yes |
| M3 over-limit minutes off by one | 2 failed | Yes |
| M4 drop the hint (old message) | 2 failed | Yes |
| M5 rule `>` becomes `>=` (120 rejected) | 4 failed | Yes |
| M6 hint computed from end instead of start | 2 failed | Yes |

## Summary for the author
- No High findings: the AC2 decision, reason codes and booking data are unchanged (also covered by M5 and the 108 existing tests).
- Worth fixing in this PR: F4 (add a cap test and one UI test for the banner text) and F5 (update AGENTS.md AC5 and README total).
- Optional: F1 wording ("the 120-minute limit allows an end time up to …"), F6 align the Explain fallback.
- F2 and F3 are unreachable from the UI; document or guard if `checkAvailability` is ever called from other code.
- Unsupported claims S1, S2, P2 were rejected after checking; they show why AI review output is not accepted without verification.

Raw outputs: `verify-branch.txt`, `perf.txt`, `security-docs.txt`, `mutations.txt`.

## After the author's update (commit 2299516)

Changes made in response to this log and to the human review by @Aiazhkkaa (2 inline comments):

| ID | Outcome | What changed / why not | Re-check |
|---|---|---|---|
| F2 | Fixed | The hint is added only when the interval is inside 00:00-24:00; the `Math.min` cap is gone. Same point as Aiazhkkaa's comment on availability.ts:71. | 23:00-26:40 → "End time cannot exceed 24:00 (1440 min).", "Booking duration is 220 min — maximum allowed is 120 min." (no "24:00" suggestion) |
| F3 | Fixed | Same guard. | -200..-50 → rule sentence without a garbled time |
| F4 | Fixed | New tests: interval past 24:00, negative start, UI test that the banner shows the 14:00 hint. The 21:00-23:59 test now checks only "59 min" and "23:00" (Aiazhkkaa's comment on availability.test.ts:151). | Mutations M1'-M6: **6 of 6 caught** (mutations-after-fix.txt); 113 tests pass |
| F5 | Fixed | AGENTS.md AC5 names the new message; README and AGENTS.md test totals 113. | - |
| U1 | Checked | Measured at 390 px: the reason wraps to 3 lines (60 px, 14 px text), no horizontal scroll. Acceptable. | u1-mobile.txt, mobile screenshot |
| F1 | Skipped (documented) | The overlap reason is shown next to the hint, so the decision is not misleading. Finding a fully free time is what Issue #6 / PR #7 (free slots) adds. | - |
| F6 | Skipped (follow-up) | Aligning the Explain fallback text and the Practice 12 Appsmith copy is outside Issue #1. | - |

Checks on 2299516: `npx vitest run` 113 passed (5 files), `npm run typecheck`, `npm run lint`, `npm run build` exit 0.
