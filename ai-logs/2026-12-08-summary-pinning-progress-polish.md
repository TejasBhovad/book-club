# 2026-12-08 — AI summary fix, pin toggle, watch progress, player polish, accessibility

Coding-agent session (Claude Code, desktop app) on `book-club-notes`.

**Editing note:** the user's messages are lightly corrected for spelling and grammar; their meaning is unchanged. Secrets are removed. The session printed `apps/api/.env`, which holds the MongoDB Atlas connection string (with password) and the OpenRouter key; neither value appears here. Where the transcript touched them, this log says `[redacted]`.

---

## Turn 1

### User

> The current UI for the AI loading state isn't good, and nothing actually gets summarised. I also need custom SVG animations, like the ones Claude has, for loading the summary. Please use real models that will work.
>
> I also need UI polish everywhere. In the video player, for example, the player is pretty bad: there's no padding in some places, and clicking around isn't satisfying. It all feels like AI slop.
>
> The pin button should actually toggle. Right now the UI looks flawed: it feels like clicking it will pin and save the note, but it only pins, and then I have to save again.
>
> I also need to know why a book says "Not started" even when I've watched the video. I want every mechanism completely built.
>
> Improve the SVGs and make them animated.
>
> Also, log all the chats in `ai-logs`.

Attached: three screenshots of the summary sheet (finished bullets that repeat the notes word for word; a loading state with only rotating text; the empty-notes drawing), the assignment brief PDF, and the stack/schema/design notes.

### Assistant: investigation

- Read the shared schemas, the summary route, the playback route, the video player, the composer and the book page.
- Called OpenRouter's public `GET /api/v1/models` to list the free models that are live today, then sent a small test prompt to each candidate, using the key from `apps/api/.env` `[redacted]`:
  - `google/gemma-4-31b-it:free` and `google/gemma-4-26b-a4b-it:free`: **429, rate-limited upstream**.
  - `nvidia/nemotron-3.5-lightning:free` and `nvidia/nemotron-3.5-super-vl:free`: **200 but `content: null`**. They think by default, and hidden reasoning used the whole token budget.
  - `nvidia/nemotron-3-ultra-550b-a55b:free` and `openrouter/free`: worked.
  - Re-tested with `reasoning: { enabled: false }` and streaming: all three Nemotron models then returned real text.
- Checked the stored playback rows. Sapiens had `positionSec: 0, durationSec: null`: leaving the page before the video loaded had sent a beacon that **overwrote progress with 0**.

**Root causes found**

1. *"Nothing gets summarised":* the first model is rate-limited, and the fallbacks returned empty content (reasoning on). The old prompt also said "repeat the timestamp in each bullet", so the model that did answer copied each note into its own bullet.
2. *"Not started":* the position was saved every 8 s while playing, but the sample video is 5 s long. The unmount beacon could save 0 before the video loaded. The shelf list (`["books"]` query) was never updated after a save, so it showed stale data.
3. *Pin:* the composer's pin chip only changed the next save's timestamp, but read like an action.

### Assistant: changes

**API**

- `routes/summary.ts` rewritten:
  - Models are tried in order until one produces a **real first token** (20 s budget each). A 429, an error chunk mid-stream, or an empty reply moves on to the next model before anything reaches the reader.
  - `reasoning: { enabled: false, exclude: true }`, `temperature: 0.3`, `max_tokens: 400`, plus `HTTP-Referer` (new `APP_URL` env) and `X-Title` headers.
  - New prompt: second person, group related notes instead of copying them, cite `(mm:ss)` only for timed notes, notes marked `[no time]`, injection guard, bullets only.
  - Five-bullet limit enforced in code (`clipToBullets`), not just in the prompt.
  - Client disconnect is detected with `res.on("close")`. `req` fires "close" as soon as the empty body is read, and the old code used that.
  - `?fresh=1` skips the cache (Regenerate). The `done` event now includes `model` and `cached`.
- Model order: `nvidia/nemotron-3-ultra-550b-a55b:free, google/gemma-4-31b-it:free, nvidia/nemotron-3.5-lightning:free, openrouter/free`, set in `.env.example`, the `env.ts` default and the local `.env`.
- Playback now stores `furthestSec` (`$max`) and `completed` (set when `ended` or within 1 s of the end, never unset). `playbackInput` accepts `ended`.
- Shared `bulletsFromSummary` drops preamble lines and `**bold**`, and joins wrapped lines. New `partialBullets` for streaming and `CITED_TIME` for `(03:12)` / `[03:12]`.
- Tests: furthest/completed tracking, the bullet clip, and preamble stripping. 17/17 passing.
- Live check: `POST /api/books/project-hail-mary/summary?fresh=1` streamed three grounded bullets in about 2.5 s from Nemotron Ultra.

**Web**

- `components/Art.tsx` + `art.css`, new animated SVGs (all disabled under `prefers-reduced-motion`):
  - Summary loader: a book whose page turns while lines write themselves, bullet dots pop in, and sparks rise.
  - `InkStar`: an eight-ray "thinking" star used as the caret on the bullet being written.
  - Empty notes: a pencil writing the first line, with a swaying ribbon.
  - Error / not found: a shelf with a gap; the neighbouring book leans in.
  - Daily limit: a rocking moon with twinkling stars.
  - Waking the server: a small book turning its page.
  - A ring spinner for video buffering.
- Summary sheet: the loader with rotating phases and shimmer bars, bullets that rise in as they stream, `(mm:ss)` chips that seek the video, Stop / Copy / Regenerate, the model name in the footer, and dedicated empty, limit and error states with Try again.
- Composer: a real `role="switch"` reading "Pinned to 01:24". It turns on once the video has been played, and the time locks when typing starts (a "Use 01:30" link re-syncs it). The submit button reads **"Save at 01:24"**, so it's clear one click pins and saves. There's a character counter, a saving spinner, an inline error with Retry, and draft restore.
- Note cards: a time chip that seeks and plays, a one-click "+ Pin to 00:05" on unpinned notes, an icon menu, and a highlight when a timeline marker is clicked.
- Video player rewritten:
  - Icons; a big play button; replay at the end; buffering and error states.
  - A custom scrubber (drag, hover time tooltip, buffered bar, keyboard).
  - Note markers with preview tooltips; clusters show a count.
  - Volume slider, speed menu, full screen on the whole player.
  - Controls auto-hide; a "Resuming at" / "You've watched this one" pill.
- Progress: saved on play, every 3 s, on pause, after a seek and at the end. Saves happen only after the reader plays or scrubs (so a visit can't overwrite progress with 0). A `keepalive` save fires on leaving the page, and the `["book"]` and `["books"]` caches update right away. The shelf shows **Watched** / **Resume 00:02** / **Not started**.
- Layout: book header with cover, rounded player, sticky video on mobile (the left column uses `display: contents`, so the player sticks above the notes), consistent 20 px panel padding, and no nested scroll on phones.
- Lint: no setState directly in effects, no ref writes during render. The summary body is a keyed component, so each run starts from clean state.

**Verified in the browser** (1280 px and 375 px, dark theme): played to the end, then the shelf showed Watched; stopped at 2 s, then Resume; saved a pinned note in one click; watched the summary loader and streaming; checked the cached replay.

**Bugs the agent introduced and caught**

- The new CSS was unlayered, so it beat Tailwind's `hidden` utility (the skip buttons showed on mobile). Fixed by moving it into `@layer components`.
- Sticky on the player was overridden by `.t-skel { position: relative }`. Fixed by moving sticky to a wrapper element.
- A finished video showed `00:05 / 00:05` while it was actually at 0.
- One edit script closed a `<div>` that a failed replace never opened. The type-check caught it.

At the end of the turn the agent pointed out that this transcript contained the database password, and asked before exporting it.

---

## Turn 2

### User

> Don't export the password, and nothing sensitive in the transcript. (Also, correct the grammar of my inputs, lol.)
>
> Also fix the scrollbars looking like a different colour, and add basic accessibility fixes if anything is missing.

### Assistant

**Scrollbars:** `color-scheme: light` / `dark` on the theme roots, plus thin themed scrollbars (`scrollbar-color` and `::-webkit-scrollbar`) using new `--scroll-thumb` tokens, so the page, the notes list and the summary sheet all match the paper / lamp-lit palette.

**Accessibility fixes**

- "Skip to content" link; every page (including 404 and book-not-found) renders inside `<main id="main">`.
- `document.title` follows the page: "The shelf · …", "Project Hail Mary · …".
- Summary dialog: focus trap (Tab / Shift+Tab cycle inside it), `inert` when closed, Escape closes it and focus returns to where it was.
- Note "…" menu: the first item gets focus on open, ↑/↓ move between items, and Escape closes the menu and returns focus to its button.
- The sort control was `role="tablist"` with no tab panels; it's now a labelled group of `aria-pressed` buttons.
- The notes list is a labelled, keyboard-focusable scroll region.
- The composer and the edit textarea link their error messages through `aria-describedby` and `aria-invalid`.
- Already present and kept: `lang="en"`, labelled icon buttons, `role="slider"` scrubber with spoken value text, `role="switch"` pin, `role="status"` toasts, reduced-motion handling, ≥40 px player targets.

**This log:** written by hand from the session. The user's messages are grammar-corrected, the connection string and key are left out, and the agent searched the file for credential patterns before finishing.

---

## Turn 3

### User

> Hovering over the play button makes it stutter in a loop, and there's no pointer cursor on the video controls. Please fix that. Also make the SVG animations feel more natural and polished, improve the Summarise hover state, and improve the dark/light mode icons: what you have right now isn't good.

### Assistant

- Play button jitter: the hover scale fought Tailwind v4's `translate` centring, so the button moved out from under the cursor. Centring moved to a non-interactive grid wrapper.
- Pointer cursor on every button and the scrubber (Tailwind's preflight resets it).
- Animations retimed with natural easing, varied durations and settle curves; reduced-motion fallbacks kept.
- Summarise hover: a tint, a ring, a sheen sweep and a spark that turns.
- New theme icon: the sun morphs into a moon with a mask and the rays fold away.

---

## Turn 4

### User

> Are the button icons flipped? The moon also looks weird. Please fix that, and the play button isn't centred. Polish the rest of the surfaces too.

### Assistant

- The skip icons had swapped paths; each now has its own correct arrow. The play triangle is optically centred.
- The moon looked like a bowl because of a -30° rotation. The rotation is gone and the stars sit top-right. The rays scattered because CSS `transform-origin` also applied to SVG `transform` attributes, so the selector now targets only the shapes that animate.
- Surface polish: balanced headings, shelf progress colours, toasts, and the sort tabs no longer wrap.

---

## Turn 5

### User

> (Pasted a Sapiens summary that just restated the three notes as three bullets.) Can we use better models that actually give a better summary than this, please?

### Assistant

- Tested every live free OpenRouter model on the real notes, with the same prompt. Nemotron 3 Ultra merged notes and paraphrased shorthand best; Nemotron 3.5 Super VL was close and much faster; Lightning copied notes; Gemma was rate-limited (429); Flint only works with reasoning on and timed out. Turning reasoning on for Ultra didn't help enough to justify 15-60 s waits.
- Model order is now `nemotron-3-ultra` → `nemotron-3.5-super-vl` → `gemma-4-31b` → `openrouter/free` (Lightning dropped).
- New prompt: merge related notes, rewrite shorthand ("hit different" becomes "affected you more than you expected") without adding facts, length follows the notes, time ranges allowed, and an optional final "To raise at club:" question. Temperature 0.4.
- A prompt version is part of the cache hash, so old summaries regenerate once.
- The sheet shows the club question as its own card, and ranges like `(00:03–00:04)` become two time chips. Echoed `[no time]` tags are removed.
- Tests: 19/19. Live check on Sapiens: two merged bullets plus a club question.
- Limit worth knowing: the summary can only be as rich as the notes. With three short notes, a good digest is still short.

---

## Turn 6

### User

> Tell me whether I need to set up Docker Compose as the assignment asks. Also tell me how to deploy to production so people can see this, and whether anything else is pending for me to do. Also update the favicons and the title, please.

### Assistant

- Checked the brief: Docker is an optional +5 ("one `docker compose up` runs the app, the API and the database"), as is a live URL (+5).
- Added a multi-stage `Dockerfile` (targets `api`, `web` with nginx, and `app` for single-service hosts), `deploy/nginx.conf` (with SSE buffering off for the summary), `docker-compose.yml` (web on :8080, api, mongo with a volume and health check), `.dockerignore` and a Render blueprint `render.yaml`.
- In production the API now serves the built web app with an SPA fallback, a content security policy that allows Google Fonts and the external sample video, and `trust proxy` for rate limiting behind Render.
- Docker isn't installed on this machine, so the compose stack wasn't run; production mode was checked by running the API with `NODE_ENV=production` and loading the app from it.
- New favicon (an open book with a bookmark, in the app's clay colour, with a dark-mode variant), `.ico` and touch icons, a web manifest, theme colours, description and social tags. Tab titles: "Book Club Notes · Your shelf", "Sapiens · Book Club Notes", "Page not found · Book Club Notes".
- Fixed the last two lint errors (hooks exported from component files) and wrote the root README: setup, Docker, tests, deploy, limitations and the AI mistake.

---

## What the AI got wrong (for the README)

- It assumed the free model list from the planning notes still worked. Gemma was rate-limited and the Nemotron "lightning" models returned empty content until reasoning was switched off. The fix was checking live with real requests rather than trusting the notes.
- It listened for client disconnects on `req.on("close")`, which fires as soon as the request body is read, not when the client goes away.
- It ranked models on a single sample. Comparing them side by side on the real notes showed that the prompt, not only the model, made summaries copy the notes.
- It printed the whole `.env` file while debugging, which put a database password into the session transcript. Grep for the key you need instead of dumping the file.
