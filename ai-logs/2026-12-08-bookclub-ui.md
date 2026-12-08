# 2026-12-08 — Book club UI, shared validation, summary stream

Session log for work in `book-club-notes`. From here on, work in this project is recorded under `ai-logs/`.

## What changed

The app now does the book-club job end to end: a reading-room shelf, a book page with video and notes, and a streamed summary. Request and response shapes live in `@bookclub/shared` as Zod schemas, and both the API and the UI parse with those schemas.

### Shared contract (`packages/shared`)

- Input schemas were already shared (`createNoteInput`, `updateNoteInput`, `playbackInput`, `listBooksQuery`, `listNotesQuery`). `validationFailure()` is the one mapping from a Zod issue to `NOTE_EMPTY`, `NOTE_TOO_LONG`, `INVALID_CATEGORY`, or `VALIDATION_ERROR`, including `field` and the too-long `details`.
- Response schemas added: `healthSchema`, `bookSummarySchema`, `bookDetailSchema`, `booksListSchema`, `noteResponseSchema`, `notesListSchema`, `playbackStateSchema`, `apiErrorSchema`.
- Summary stream schemas: `summaryStatusSchema`, `summaryDeltaSchema`, `summaryDoneSchema`, `summaryErrorSchema`, and `summaryEventSchema` (discriminated on `event`).
- `formatTimestamp` / `spokenRange` and `bulletsFromSummary` are shared so the clock and the bullet parser are not reimplemented in the UI.

`BookSummary` now includes `accentLight`. The shelf list returns the same shape as a book detail (`noteCount` and `playback`) so the shelf can show progress and note counts without a second request per book.

### API

- Outgoing JSON is checked with `sendParsed` before it is sent.
- `GET /api/books` still filters with `?category=` and sorts by `order`. Each book includes this reader's note count and playback.
- `POST /api/books/:bookId/summary` streams SSE: `status`, `delta`, `done`, or `error`.
  - No notes → `400 VALIDATION_ERROR`.
  - Unknown book → `404 BOOK_NOT_FOUND` (existing book param).
  - Daily cap (`AI_DAILY_LIMIT`, default 10) → `429 RATE_LIMITED` with `resetAt`. The slot is reserved before the model call and refunded if the model never answers, so a failure does not spend a summary.
  - No key, or every model fails to connect → `502 AI_UPSTREAM_ERROR`.
  - A drop after the stream has started is an SSE `error` event with the same code. The quota is refunded.
  - The same notes (hash of body, timestamp, and `updatedAt`) are replayed from `summaries` and do not spend another summary.
- `POST /api/books/:bookId/playback/beacon` accepts `text/plain` as well as JSON, because `navigator.sendBeacon` often sends plain text.
- Seed covers are the generated SVGs, with the reading-room accent and light accent. Startup upserts the catalog so an existing database picks up those fields. Book ids are unchanged (`project-hail-mary`, `the-midnight-library`, `klara-and-the-sun`, `atomic-habits`, `sapiens`).

### UI

Reading Room (`ai-logs/reading-room-design-system`) is the visual system: paper, hairlines, Fraunces / Inter / JetBrains Mono, generated covers, terracotta only for chrome.

Transitions from transitions.dev, pasted as the `t-*` snippets:

| Surface | Snippet |
| --- | --- |
| Note sort (Newest / Video order) | tabs sliding |
| Video frame while metadata loads | skeleton reveal |
| Shelf placeholders | the skeleton pulse keyframes, in normal flow, because a responsive cover grid cannot sit in the snippet's absolute stack |
| Deleted-note undo | toast |
| Empty or rejected note | error shake |
| Waking server, and summary status | thinking states |
| Summary tokens | streaming text |
| Summary body | panel reveal |

The category filter is the design's underline radiogroup, not the pill tabs. The summary sheet slides from the right (bottom on a narrow screen) at 200ms, which is the reading-room sheet, with the panel snippet on the body. Pressed buttons scale to 0.98. `prefers-reduced-motion` is kept on every snippet.

Pages:

- `/` shelf, `?category=fiction|nonfiction`.
- `/books/:bookId` video, notes, `?sort=time`, summary sheet.
- Drafts persist per book in `localStorage`. Delete offers Undo for 5 seconds by creating the note again (the API has no restore).
- Theme follows the system until the header toggle stores a choice.

## Checks

- `pnpm --filter api exec tsc --noEmit` and `pnpm --filter web exec tsc -b --noEmit` passed.
- `pnpm --filter api test`: 15 tests passed, including summary limit, upstream failure with a refund, a streamed summary, a cached replay, and a `text/plain` beacon.
- In the browser: shelf loaded five generated covers; fiction filter left three books at `?category=fiction`; opening Project Hail Mary showed the video (`00:05`) and the notes panel; a pinned note saved and came back as `▶ 00:00`; an empty save showed "Note can't be empty"; the shelf then read "1 note". Light theme showed paper, Fraunces, and the ink underline.

## README

Live demo is https://book-club-f36r.onrender.com. The Render deploy steps are gone from the README. The free-tier sleep note stays under known limitations.

## Left as-is

- Playback controls are words (Play, Mute, Full) on the cream scrim rather than a second icon set.
- The category filter filters the full list in the browser so the counts stay honest. `GET /api/books?category=` is still the server contract and is what an invalid category hits.
