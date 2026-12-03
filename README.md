# Practice 13 evidence (Alikhan)

Screenshots for PR "Make Today's Schedule readable (#5)". This branch is never merged into `main`.

- `timeline-before-1280.png`, `timeline-before-390.png` — `main` at 37a4a4d, Study Room C, 12:00–14:01, current time 09:00
- `timeline-after-1280.png`, `timeline-after-768.png`, `timeline-after-390.png` — `fix/timeline-table` at 92e95a8, same input
- Taken with playwright-core + Chrome on the production build (`vite build` + `vite preview`)

## Review round 2 (PR #10, commit 53d4230)
- `review2-after-B204-390.png`, `review2-after-B204-1280.png` — Computer Lab, 12:00–14:01: "No bookings today" + "Your request"
- `review2-after-C310-wide-640.png`, `review2-after-C310-wide-390.png` — Study Room C, 06:30–22:30 (window 06:00–23:00): last tick labels spaced
- `review2-after-C310-1280.png` — Study Room C, 12:00–14:01: unchanged
