import { z } from "zod";

export const NOTE_MAX = 2000;
export const CATEGORIES = ["fiction", "nonfiction"] as const;
export const NOTE_TIMESTAMP_MAX_SEC = 60 * 60 * 6;

export type Category = (typeof CATEGORIES)[number];

/** User-visible length. An emoji counts as 1, not as its UTF-16 code units. */
export const charLength = (value: string) => [...value].length;

export const noteBody = z
  .string({ error: "Note text is required" })
  .trim()
  .superRefine((value, ctx) => {
    if (value.length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "Note can't be empty",
        params: { code: "NOTE_EMPTY" },
      });
      return;
    }
    const actual = charLength(value);
    if (actual > NOTE_MAX) {
      ctx.addIssue({
        code: "custom",
        message: `Note can't exceed ${NOTE_MAX} characters (you have ${actual}).`,
        params: { code: "NOTE_TOO_LONG", max: NOTE_MAX, actual },
      });
    }
  });

const timestampSec = z.number().min(0).max(NOTE_TIMESTAMP_MAX_SEC).nullable();

export const createNoteInput = z.object({
  body: noteBody,
  timestampSec: timestampSec.optional().default(null),
});

export const updateNoteInput = z
  .object({
    body: noteBody.optional(),
    timestampSec: timestampSec.optional(),
  })
  .refine((value) => value.body !== undefined || value.timestampSec !== undefined, {
    message: "Nothing to update",
    params: { code: "VALIDATION_ERROR" },
  });

export const playbackInput = z.object({
  positionSec: z.number().min(0),
  durationSec: z.number().positive().optional(),
});

export const listBooksQuery = z.object({
  category: z
    .enum(CATEGORIES, { error: "Category must be fiction or nonfiction" })
    .optional(),
});

export const listNotesQuery = z.object({
  sort: z.enum(["newest", "time"]).optional(),
});

export type CreateNoteInput = z.infer<typeof createNoteInput>;
export type UpdateNoteInput = z.infer<typeof updateNoteInput>;
export type PlaybackInput = z.infer<typeof playbackInput>;
export type ListBooksQuery = z.infer<typeof listBooksQuery>;
export type ListNotesQuery = z.infer<typeof listNotesQuery>;

export type BookSummary = {
  id: string;
  title: string;
  author: string;
  category: Category;
  blurb: string;
  coverUrl: string | null;
  videoUrl: string;
  accent: string;
  order: number;
};

export type PlaybackState = {
  positionSec: number;
  durationSec: number | null;
  updatedAt: string;
};

export type BookDetail = BookSummary & {
  noteCount: number;
  playback: PlaybackState | null;
};

export type NoteResponse = {
  id: string;
  bookId: string;
  body: string;
  timestampSec: number | null;
  createdAt: string;
  updatedAt: string;
};
