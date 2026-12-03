# Team workflow

This repository is used for Practice work #13 (Git, issue tracking and code review).
Every change follows the same path:

```
issue -> branch -> commit(s) -> pull request -> teammate review -> checks pass -> merge
```

## Rules

1. **Issue first.** Open or pick an issue before changing code. It states the current behaviour,
   the expected behaviour and the acceptance criteria. Keep the scope small.
2. **One branch per issue.** Name it `fix/...`, `test/...` or `docs/...`. Never commit or push to `main`.
3. **Meaningful commits.** Reference the issue in every commit message, for example
   `Improve feedback for durations over 120 min (#1)`.
4. **Pull request into `main`.** Fill in the template: linked issue, problem, changed files,
   real test output, risks. Request a review from a teammate. Do not approve your own PR.
5. **Review gate.** `main` is protected: a PR needs one approving review and a green `ci` check
   before it can be merged. The reviewer leaves at least two substantive comments or questions and
   records Approve, Request changes or a rejection with a reason.
6. **If a gate fails, do not merge.** Leave the PR open and write `NO MERGE` with the blocker and
   the next step.

## Checks (the `ci` workflow runs them on every PR)

```bash
npm ci
npx vitest run
npm run typecheck
npm run lint
npm run build
```

## Data and safety

- All rooms, bookings and names in `src/data/campus.ts` are fictional. Do not change them.
- Do not change booking decisions (`findViolations` / `checkAvailability` rules) unless an issue asks for it.
- Never commit secrets, API keys, tokens, `.env` files or real personal data.
- AI assistants follow `AGENTS.md`: they may inspect the repository, make focused edits on a feature
  branch and run local tests. They never push to `main`, merge, deploy or handle secrets; a human
  reviews and approves every change.

## Roles in this practice

| Issue | Author (branch and PR) | Reviewer |
|---|---|---|
| #1 Improve feedback for a duration over 120 min | @Kanaagaat | @Aiazhkkaa |
| #2 Regression tests for 0 / 120 / 121 minutes | @Alihansagat | @Kanaagaat |
| #3 Bounded background-agent task for Issue #2 | @Aiazhkkaa | @Alihansagat |
