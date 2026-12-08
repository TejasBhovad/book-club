# Book Club Notes

A small web app for a fictional book club: browse five books, watch each one's intro video, keep notes pinned to moments in it, and get an AI digest of your notes for club night.

**Live demo:** _add your Render URL here_

| Layer | Stack |
| --- | --- |
| Web | React 19, Vite, TypeScript, Tailwind CSS 4, TanStack Query, React Router |
| API | Node 24, Express 5, Mongoose 9, Zod |
| Shared | `packages/shared`: Zod schemas and helpers used by both sides |
| Database | MongoDB (Atlas in production, a container with Docker, local otherwise) |
| AI | OpenRouter free models, streamed over server-sent events |
| Tests | Vitest, Supertest, mongodb-memory-server |

## Run it

### Option 1: Docker (one command)

Needs [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
docker compose up --build
```

Open <http://localhost:8080>. This starts three containers: `web` (the built app behind nginx), `api` (Express) and `mongo` (data kept in a named volume).

The AI summary needs an OpenRouter key. To turn it on, create a `.env` file next to `docker-compose.yml`:

```
OPENROUTER_API_KEY=sk-or-...
```

Everything else works without it.

### Option 2: Local development

Needs Node 24 and a MongoDB (local `mongod`, or a free Atlas cluster).

```bash
corepack enable
pnpm install
cp apps/api/.env.example apps/api/.env   # then set MONGODB_URI and OPENROUTER_API_KEY
pnpm dev
```

- Web: <http://localhost:5173> (Vite proxies `/api` to the API)
- API: <http://localhost:4000/api/health>

Books are seeded automatically when the API starts (`pnpm seed` does it by hand). Notes start empty.

## Test

```bash
pnpm test
```

The tests run against an in-memory MongoDB, so they need no database or network. They cover:

- unknown book ids, empty notes and notes over 2,000 characters, each rejected with a JSON error (`code`, `message`, `field`);
- note create, edit and delete, and sorting by time or by newest;
- saving and resuming playback, including furthest point and completion;
- the summary: no notes means no model call, the five-bullet limit, parsing model output, and the daily limit.

Type-check and lint: `pnpm --filter api typecheck`, `pnpm --filter web lint`, `pnpm --filter web build`.

## Deploy (Render + MongoDB Atlas, free tiers)

The production image (`Dockerfile`, default target `app`) runs the API and serves the built web app from the same origin, so there's one URL and no CORS.

1. **MongoDB Atlas:** create a free M0 cluster. Under *Database Access*, add a user. Under *Network Access*, allow `0.0.0.0/0` (Render's free tier has no fixed IP). Copy the `mongodb+srv://…` connection string and add a database name, e.g. `…mongodb.net/bookclub`.
2. **Push this repo to GitHub.**
3. **Render:** *New → Blueprint*, then pick the repo. `render.yaml` creates one free Docker web service. Fill in:
   - `MONGODB_URI`: the Atlas string
   - `OPENROUTER_API_KEY`: your OpenRouter key
   - `APP_URL`: the service's URL, e.g. `https://book-club-notes.onrender.com`
4. Wait for the first deploy (a few minutes), then open the URL. `/api/health` should return `{"ok":true,"db":"up"}`.

Render's free services sleep after about 15 minutes idle. The first visit after that takes 30–60 s, and the app shows a "waking the server" state meanwhile.

## How it works

- **Notes:** `GET/POST /api/books/:id/notes`, `PATCH/DELETE /api/books/:id/notes/:noteId`. A note can be pinned to the current video time; clicking it seeks the video. If a save fails, the typed text stays in the box, and drafts survive a reload.
- **Playback:** `PUT /api/books/:id/playback` stores the position, the furthest point reached and whether the video finished. It saves during play, on pause, after seeking, at the end, and on leaving the page (keepalive / `sendBeacon`). The shelf shows *Watched*, *Resume 00:02* or *Not started*.
- **AI summary:** `POST /api/books/:id/summary` streams server-sent events. The server orders the notes, builds a prompt that allows only facts from the notes, and tries each model in `OPENROUTER_MODELS` until one produces a first token. The reader never sees a failed model. Limits: 5 bullets (enforced in code) and 10 summaries a day per reader (atomic counter; a failed call is refunded). With no notes, the server skips the model. Results are cached until the notes change. The key never leaves the server.
- **Errors:** every API error has the same shape, `{ "error": { "code", "message", "field?", "details?" } }`.

## Known limitations

- **One demo reader, no sign-in**, as the brief asks. Everyone who opens the deployed app shares the same notes and the same 10 summaries a day.
- **Free AI models.** OpenRouter's free models are sometimes rate-limited or slow, so the server falls back through several. A summary can only be as rich as the notes: three short notes make a short digest.
- **Same sample video** for every book, as the brief asks. It's hosted by MDN, not by this app.
- **Render free tier** cold starts (see above).
- There are no end-to-end browser tests; the API has automated tests, and the UI was checked by hand at desktop and phone widths in light and dark themes.

## AI usage

Built with Claude Code. Session logs are in [`ai-logs/`](ai-logs/). Secrets (database password, API key) are redacted, and the user's messages are lightly grammar-corrected.

### One thing the AI got wrong, and how I caught it

**The shelf said "Not started" for a book I had watched to the end.** I caught it by testing the app by hand: I watched Sapiens, went back to the shelf, and it still said "Not started". After a refresh it still did, so the problem was on the server, not only in the UI.

The AI's playback saving had three bugs:

1. It saved the position every 8 seconds, but the sample video is only 5 seconds long, so a full watch could end before any timed save.
2. Leaving the page sent a final save even if the video hadn't loaded yet, which **overwrote the real position with 0**. The database row confirmed it: `positionSec: 0, durationSec: null`.
3. The shelf's cached book list was never updated after a save, so it showed old data even when the save worked.

The fix:

- Save on play, every 3 s, on pause, after a seek, at the end, and on leaving the page.
- Only save after the reader has actually played or scrubbed.
- Store the furthest point (`$max`) and a `completed` flag that is never unset.
- Update the shelf's cache after each save.

A test now covers the furthest point and the completed flag (`apps/api/test/playback.test.ts`).

### The summary just repeated my notes, so I reworked the prompt and the models

Once the summary worked, its output still wasn't good enough. For Sapiens, my three short notes came back as three bullets that basically said the same things again. The original system prompt told the model to "repeat the timestamp in each bullet", which pushed it towards one bullet per note. The second version asked it to group related notes, but it still allowed up to 5 bullets with no link to how many notes there were. It never asked the model to rewrite shorthand, so the model mostly changed "I" to "you".

What I changed:

1. **Compared the models side by side.** I sent the same real notes and the same prompt to every free OpenRouter model that was live:
   - **Nemotron 3 Ultra** merged notes and paraphrased best.
   - **Nemotron 3.5 Super VL** was close and faster.
   - **Nemotron Lightning** copied the notes word for word.
   - **Gemma 4** was rate-limited.
   - **Flint** only works with reasoning on, and it timed out.

   Turning reasoning on for Ultra made it 15–60 s slower without clearly better output, so it stays off.
2. **Rewrote the system prompt** (`apps/api/src/routes/summary.ts`). It now tells the model to:
   - merge related notes into one bullet;
   - rewrite shorthand as clear sentences without adding facts ("hit different" becomes "affected you more than you expected");
   - match the length to the notes (1–3 notes means 1–2 bullets);
   - cite times or time ranges only from timed notes, and never echo "[no time]";
   - optionally end with a "To raise at club:" question built from the notes.

   Temperature went from 0.3 to 0.4.
3. **Changed the model order** (`OPENROUTER_MODELS`): Nemotron 3 Ultra, then Nemotron 3.5 Super VL, then Gemma 4 31B, then `openrouter/free`. Lightning was dropped.
4. **Updated the parsing and UI to match:**
   - the club question shows as its own card;
   - ranges like `(00:03–00:04)` become two clickable time chips;
   - a prompt version is part of the cache key, so summaries made with the old prompt are regenerated.

My Sapiens notes were "greatest history of humans" (00:03), "how we evolved to urban cities" (00:04) and "real ending hit different" (00:04).

Before (old prompt, same model):

- You call it the greatest history of humans you've read (00:03)
- The real ending hit you differently than expected (00:04)
- You're struck by how we evolved into urban cities (00:04)

After:

- You consider it the greatest history of humans, tracing our evolution into urban cities (00:03–00:04).
- The real ending affected you more than you expected (00:04).
- To raise at club: What about the ending resonated so strongly with you?

### Other misses

The planning notes said Gemma 4 on OpenRouter's free tier would handle summaries. In practice it was rate-limited, and the fallback models returned empty text because they spent the token budget on hidden reasoning, so the Summarise button produced nothing. More are listed at the end of each log in `ai-logs/`.
