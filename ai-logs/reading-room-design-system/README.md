# Reading Room — design system for Book Club Notes

A warm, editorial, calm system for a small book-club web app: a library reading room at golden hour, not a SaaS dashboard.

Stack it targets: **React 19 + TypeScript + Tailwind CSS 4 + shadcn/ui**.

```
reading-room-design-system/
├── README.md          ← this guide (principles, tokens, components, rules)
├── tokens.json        ← every token, light + dark, machine-readable
├── theme.css          ← drop-in Tailwind 4 theme with shadcn/ui variable names
├── specimen.html      ← open in a browser: swatches, type scale, covers, components
└── covers/            ← the five generated book covers (SVG, 200 × 300)
```

---

## 1. Principles

1. **The covers carry the colour.** Each book's accent lives on its cover, its progress line and its video scrubber. Everything else stays in paper, ink and hairlines.
2. **Hairlines, not boxes.** Separate things with 1px rules and space. On the Library, books are objects on a shelf, never cards in a grid. Use a surface panel only where content needs a working area (the notes panel, the summary sheet).
3. **Quiet chrome.** Ghost icon buttons, text tabs with an underline, no bordered pills in the header. The interface should disappear behind the books and the notes.
4. **Time is typeset.** Every timestamp (`01:24`, `03:10`) is JetBrains Mono with tabular numbers, so time reads as data, consistently, everywhere.
5. **Calm motion.** 150–200 ms ease-out, small distances. Nothing bounces. `prefers-reduced-motion` turns movement off.

### Don't

- No left-border accent cards, gradient washes, glassmorphism or emoji icons.
- No coloured chips for categories on the shelf: use the small-caps text label.
- No boxed callouts for status messages: a plain line with a small icon.
- No real publisher cover art: use the generated cover series (section 6).

---

## 2. Colour

### Core palette

| Token | Light | Dark ("lamp-lit") | Use |
|---|---|---|---|
| `paper` (background) | `#F6F1E7` | `#16130F` | Page background, with 3% grain |
| `surface` | `#FFFDF8` | `#1F1B16` | Notes panel, sheets, menus, tooltips |
| `raised` | `#EFE8DA` | `#29241D` | Count chips, kbd keys, subtle fills |
| `field` | `#FFFFFF` | `#1A1713` | Textareas and inputs |
| `ink` | `#1C1A17` | `#EDE6D9` | Primary text |
| `ink-2` | `#3A3530` | `#D2C9BA` | Long-form body (blurbs), secondary values |
| `muted` | `#6B6358` | `#A89E8F` | Meta, helper text, inactive tabs |
| `line` (hairline) | `#E4DCCD` | `#332C24` | Rules, borders, dividers |
| `track` | `#E4DBCA` | `#332C23` | Progress tracks, skeletons |
| `accent` (terracotta) | `#B4532A` | `#E07A4C` | Primary buttons, wordmark glyph, focus on app chrome |
| `accent-text` | `#A24A24` | `#E9946B` | Accent used as text on paper |
| `on-accent` | `#FFFDF8` | `#16130F` | Text on accent fills |
| `danger` | `#A8321F` | `#F08A7A` | Errors, over-limit counter |
| `warning` (amber) | `#8A5A00` | `#E2B15C` | Character counter from 1,800 |

### Categories (text labels, small caps)

| Category | Light | Dark |
|---|---|---|
| Fiction (ink blue) | `#3F5E8C` | `#A9C1E3` |
| Nonfiction (sage) | `#3F6A46` | `#A7CFAE` |

The spec's sage `#4E7A55` was darkened to `#3F6A46` so 11px labels pass WCAG AA on paper.

### Book accents

Each book has a **cover** colour (the spine colour) and a **light** variant for anything drawn on dark backgrounds: the dark-mode progress fill, timestamps in dark mode, and the scrubber fill on the video.

| Book | Category | Cover | Light variant |
|---|---|---|---|
| Project Hail Mary — Andy Weir | Fiction | `#1E3A50` | `#8DB8D6` |
| Atomic Habits — James Clear | Nonfiction | `#7E3426` | `#E09A84` |
| Klara and the Sun — Kazuo Ishiguro | Fiction | `#7A5313` | `#E2B868` |
| Four Thousand Weeks — Oliver Burkeman | Nonfiction | `#2C5640` | `#8CC39F` |
| Piranesi — Susanna Clarke | Fiction | `#463A63` | `#B1A2DA` |

On the Book page the accent is used for: progress fill, scrubber fill, pinned-time buttons (`▶ 03:12`), the "under the playhead" note tint (accent at 7% / 10% dark) and its border (35% / 40%), and focus rings on that page.

### Contrast (checked)

`muted` on `paper` ≈ 5.2:1 · `accent` on `surface` ≈ 4.9:1 · `on-accent` on `accent` ≈ 4.9:1 · Hail Mary `#2E5E7E` timestamp on `surface` ≈ 6.9:1 · dark `muted` on dark `surface` ≈ 6.8:1. Disabled controls are exempt but still use `#8A8174` / `#7A7062`.

---

## 3. Typography

| Role | Font | Size / line-height | Weight | Notes |
|---|---|---|---|---|
| Display (Library H1) | Fraunces | 56/1.0 desktop · 40/1.0 mobile | 300 | tracking −0.025em |
| Page heading (Book H1) | Fraunces | 32/1.15 | 500 | tracking −0.01em |
| Section / sheet title | Fraunces | 22–28/1.2 | 400–500 | "Notes", "Summary of your notes" |
| Book title (shelf) | Fraunces | 19/1.25 desktop · 20/1.2 mobile | 500 | |
| Wordmark | Fraunces | 20 desktop · 18 mobile | 500 | with the bookmark glyph |
| Body / note text | Inter | 15/1.55 | 400 | preserves line breaks |
| Lead / subtitle | Inter | 17/1.55 | 400 | `muted`, max ~520px wide |
| UI labels, buttons | Inter | 14–15 | 500 | |
| Meta, helper | Inter | 12–13 | 400 | `muted` |
| Overline / category | Inter or Mono | 11–12, uppercase | 500 | tracking 0.12–0.14em |
| Timestamps, counts | JetBrains Mono | 12–13 | 400–500 | `font-variant-numeric: tabular-nums` |

Google Fonts: `Fraunces:opsz,wght@9..144,300;9..144,400;9..144,500`, `Inter:wght@400;500;600`, `JetBrains+Mono:wght@400;500`.

---

## 4. Space, radius, elevation

- **Grid:** 4px base. Common steps: 4, 8, 12, 16, 20, 24, 32, 40, 56, 72, 96.
- **Layout:** content max-width 1200px; side padding 24px (16px under 640px).
- **Breakpoints:** mobile < 640, tablet 640–1023, desktop ≥ 1024 (Book page switches to its 7/5 split here).
- **Radius:** panels and cards 14px · inputs and buttons 10px · note cards 12px · tooltips 10px · chips and avatars 999px · book covers 2px (spine) / 4px (fore-edge).
- **Tap targets:** ≥ 44 × 44px. Visually small controls (scrubber markers, time buttons) keep a 44px hit area.

| Elevation | Value |
|---|---|
| Paper shadow (panels) | `0 1px 0 #E4DCCD, 0 8px 24px -12px rgba(28,26,23,.18)` · dark: `0 1px 0 #2C261F, 0 10px 28px -12px rgba(0,0,0,.6)` |
| Book cover | `0 1px 1px rgba(0,0,0,.18), 0 18px 24px -16px rgba(28,26,23,.55)` |
| Shelf plank | 10px tall: 2px highlight `#F3EADA` then `#DCCDB3 → #CDBB9C` · dark: `#4A3F33`, `#2E271F → #221D17`; shadow `0 10px 14px -10px rgba(28,26,23,.35)` |
| Sheet | `-24px 0 48px -24px rgba(0,0,0,.35)` over a scrim `rgba(28,26,23,.38)` / dark `rgba(0,0,0,.55)` |
| Paper grain | `radial-gradient(ink at 3–3.5% 1px, transparent 1px)` at 4px × 4px |

---

## 5. Motion

| What | Duration | Easing | Detail |
|---|---|---|---|
| Hover / focus colour | 150ms | ease-out | |
| Cover lift on hover | 200ms | ease-out | `translateY(-2px)` + slightly longer shadow |
| Note marker appear | 120ms | ease-out | scale 0.6 → 1 |
| New note highlight | 1s | ease-out | accent tint fading to none |
| Sheet open | 200ms | ease-out | slide from right (desktop) / bottom (mobile) |
| Controls auto-hide | after 2s playing | 150ms fade | show on hover, tap or focus |

With `prefers-reduced-motion: reduce`: no translate or scale; fades only, 0–100ms.

---

## 6. The cover series

Real cover art is never used. Every book gets a generated cover in one consistent series, so the shelf looks like a designed edition:

- Solid **cover colour**, a 12px spine shade on the left edge (dark 2px line, soft highlight).
- **Author** top-left: 9px Inter, uppercase, tracking 0.18em, cream at 82%.
- **Title** bottom-left: Fraunces 400, ~23px at 214px cover width, cream `#F6EEDD`.
- **One abstract motif** in cream `#F3E9D6` (opacity 0.2–0.9), centred in the middle third:
  - Project Hail Mary: a dimming sun (`#E7B45E`) with halo rings and scattered stars
  - Atomic Habits: seven bars growing step by step
  - Klara and the Sun: a sun (`#F0C46A`) sitting on the horizon
  - Four Thousand Weeks: a grid of small squares, the first rows filled (weeks lived)
  - Piranesi: a row of arches above tide lines

Ready-made SVGs are in `covers/`. Fallback for any new book: cover colour + title + author, no motif.

---

## 7. Components

### Header
Wordmark (bookmark glyph in `accent` + "Book Club Notes" in Fraunces). Right: initials avatar (30px, accent at 12% fill, `accent-text` initials) + "Reading as Demo Reader", a 20px vertical hairline, ghost theme-toggle icon button (44px, `muted`). No borders, no background bar.

### Filter tabs (SegmentedFilter)
Text tabs on a full-width hairline: label 15/500 + count in Mono 12 `muted`. Active tab: `ink` text and a 2px `ink` underline overlapping the hairline; inactive: `muted`. `role="radiogroup"` with `role="radio"` items, roving tabindex, ←/→ move between options, synced to `?category=`. The right end of the row holds a quiet summary ("3 in progress · 7 notes").

### Shelf + BookCover + BookMeta
Grid `repeat(auto-fill, minmax(180px, 1fr))`, column gap 32, row gap 56 — 5 across at 1200px. Each item is one link: the cover (2:3, 6px inset) stands on a plank segment that extends 16px into the gaps, so each row reads as one continuous shelf. Below: category label, title, author, a **2px** progress line in the book colour with the resume time in Mono on its right, then "4 notes" in `muted`. Not started: empty track + "Not started".
**Mobile:** list rows (92 × 138 cover left, text right), 20px vertical padding, hairline between rows.
**Skeleton:** the same shapes in `track` with a soft diagonal shimmer; same dimensions, no layout shift.

### Status lines
Slow first load replaces the subtitle with a plain line: small open-book icon in `accent-text` + "Waking the server — the free host naps when idle. This can take up to a minute." Offline banner: a thin full-width bar at the top in `raised` with `ink` text.

### ErrorState / NotFound
Centred, no card: a line illustration (shelf with a gap) in `muted`, Fraunces 28/400 heading, one `muted` sentence showing the API's `error.message`, then a solid `ink` button ("Try again") or a link styled as a button ("Back to the shelf"). The requested id shows in Mono on a `raised` background.

### Buttons
- **Primary:** `accent` fill, `on-accent` text, 44px tall, radius 10, 14–15/500.
- **Neutral solid:** `ink` fill, `paper` text, for recovery actions on empty pages.
- **Secondary:** `surface` fill, 1px `line` border ("Summarise", "Cancel", "Stop").
- **Ghost icon:** transparent, `muted` icon, 44 × 44, always with `aria-label`.
- **Disabled:** `#E9E1D2` / `#2C261F` fill with `#8A8174` / `#7A7062` text; reason shown as helper text or tooltip.

### VideoPlayer
Native `<video>` with custom controls on a bottom scrim (transparent → `rgba(10,9,8,.72)`): play, time `01:24 / 03:10` in Mono, scrubber, mute, speed (0.75×–2×), fullscreen. Controls are cream `#F6F1E7` on the dark video.
**Scrubber:** 6px track at 26% cream, fill in the book's light variant, 14px cream thumb with a 3px accent focus ring; `role="slider"` with `aria-valuetext` ("1 minute 24 seconds of 3 minutes 10 seconds").
**NoteMarker:** 10px dot in `#E07A4C` with a 2px `surface` ring, 24 × 44 hit area; tooltip shows the time in Mono plus the first 60 characters of the note. Notes within 1s merge into one marker with a count.
**ResumePill:** top-left, `rgba(20,17,14,.78)`, "Resuming at 01:24 · Start over", visible for 4s.
Keyboard: Space, ←/→ ±5s, M, F (ignored while typing).

### NotesPanel, NoteCard, NoteComposer
- **Panel:** `surface`, radius 14, paper shadow, sticky; header "Notes" (Fraunces 22) + Mono count chip, "Summarise" (secondary, sparkle icon in `accent`), sort toggle "Newest | Video order".
- **Composer:** auto-growing textarea (3–10 rows, radius 10, `field` background) · pin toggle "Pin to 01:24" (book accent at 7% fill, 35% border, accent text when on; `muted` outline when off) · counter "0 / 2,000" in Mono (`muted` → `warning` at 1,800 → `danger` above 2,000) · Save (⌘/Ctrl + Enter). Errors: inline under the textarea on a 7% `danger` tint with the API message and a Retry link; text is never cleared on failure; drafts persist per book with a "Draft restored" hint.
- **NoteCard:** radius 12, 1px `line`. Top row: pinned time button `▶ 03:12` in the book accent (Mono 13/500) or "Unpinned" in `muted`; relative time + "…" menu (Edit, Pin to current time / Unpin, Delete). Body 15/1.55 with line breaks, clamped at 8 lines. The note under the playhead (±2s) gets the accent tint and border. Edit mode turns the card into the composer in place (Cancel / Save, Esc cancels).
- **Empty:** line illustration of an open book with a terracotta bookmark, "No notes yet", one sentence of guidance.

### SummarySheet
Right sheet 480px (bottom sheet at 85% height on mobile). Title Fraunces 26, subtitle "Built only from your notes — nothing else.", quota line in Mono ("7 of 10 summaries left today"). Up to 5 bullets with 6px accent dots; timestamps inside bullets render as small accent time buttons that seek the video; a 2px accent caret on the streaming bullet; footer shows "Writing from your 4 notes…" + Stop. Limit reached: hourglass icon, "You've used all 10 summaries for today.", reset time in Mono. Upstream error: "The AI service didn't respond. This didn't use one of your 10 summaries." + Retry.

### Toasts
Sonner, bottom-centre on mobile, bottom-right on desktop. `ink` background, `paper` text, radius 10, action link in `accent` on dark ("Note deleted · Undo", 5s).

---

## 8. Accessibility checklist

- Text meets WCAG AA (4.5:1, 3:1 at 24px+) in both themes.
- Visible focus rings: the book accent on the Book page, terracotta elsewhere (2px ring, 2px offset).
- Every icon-only button has an `aria-label`; decorative SVGs have `aria-hidden="true"`.
- Real elements only: `<button>`, `<a href>`, `<textarea>` with a `<label>`; no clickable divs.
- Categories and states never rely on colour alone (text labels, icons, counts).
- Respect `prefers-reduced-motion` and `prefers-color-scheme` (with a manual toggle stored per reader).

---

## 9. Using it in the app

1. Copy `theme.css` into `src/index.css` (or import it from there). It already contains `@import "tailwindcss"`.
2. Load the three Google Fonts in `index.html`.
3. shadcn/ui components pick up the colours automatically through the standard variables (`--background`, `--primary`, `--border`, `--ring`, …).
4. Toggle dark mode by putting `.dark` on `<html>`; default to the system setting.
5. Set the current book's accent on the Book page root:

```tsx
<div style={{ "--book": book.accent, "--book-light": book.accentLight } as React.CSSProperties}>
  <span className="font-mono text-[13px] text-book dark:text-book-light">▶ 03:12</span>
</div>
```

Useful utilities from the theme: `bg-paper`, `bg-surface`, `bg-raised`, `text-ink`, `text-muted`, `border-hairline`, `text-accent-text`, `text-fiction`, `text-nonfiction`, `font-display`, `font-mono`, `rounded-card`, `rounded-field`, `shadow-paper`, `shadow-cover`, `bg-grain`.
