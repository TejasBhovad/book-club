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
  /** True when the video reached its end. Once finished, a book stays finished. */
  ended: z.boolean().optional(),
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

export const playbackStateSchema = z.object({
  positionSec: z.number(),
  durationSec: z.number().nullable(),
  /** Furthest point the reader has reached, so rewinding never loses progress. */
  furthestSec: z.number(),
  completed: z.boolean(),
  updatedAt: z.string(),
});

export const bookSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  author: z.string(),
  category: z.enum(CATEGORIES),
  blurb: z.string(),
  coverUrl: z.string().nullable(),
  videoUrl: z.string(),
  accent: z.string(),
  accentLight: z.string(),
  order: z.number(),
});

export const bookDetailSchema = bookSummarySchema.extend({
  noteCount: z.number().int().nonnegative(),
  playback: playbackStateSchema.nullable(),
});

export const booksListSchema = z.object({
  books: z.array(bookDetailSchema),
});

export const noteResponseSchema = z.object({
  id: z.string(),
  bookId: z.string(),
  body: z.string(),
  timestampSec: z.number().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const notesListSchema = z.object({
  notes: z.array(noteResponseSchema),
});

export const healthSchema = z.object({
  ok: z.boolean(),
  db: z.enum(["up", "down"]),
});

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    field: z.string().optional(),
    details: z.record(z.string(), z.unknown()).optional(),
  }),
});

export const summaryStatusSchema = z.object({
  phase: z.enum(["reading", "writing"]),
  model: z.string().optional(),
  noteCount: z.number().int().nonnegative(),
  remaining: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
});

export const summaryDeltaSchema = z.object({
  text: z.string().min(1),
});

export const summaryDoneSchema = z.object({
  bullets: z.array(z.string().min(1)).max(5),
  model: z.string(),
  cached: z.boolean(),
  remaining: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
});

export const summaryErrorSchema = z.object({
  code: z.literal("AI_UPSTREAM_ERROR"),
  message: z.string(),
});

export const summaryEventSchema = z.discriminatedUnion("event", [
  z.object({ event: z.literal("status"), data: summaryStatusSchema }),
  z.object({ event: z.literal("delta"), data: summaryDeltaSchema }),
  z.object({ event: z.literal("done"), data: summaryDoneSchema }),
  z.object({ event: z.literal("error"), data: summaryErrorSchema }),
]);

export type BookSummary = z.infer<typeof bookSummarySchema>;
export type PlaybackState = z.infer<typeof playbackStateSchema>;
export type BookDetail = z.infer<typeof bookDetailSchema>;
export type NoteResponse = z.infer<typeof noteResponseSchema>;
export type SummaryEvent = z.infer<typeof summaryEventSchema>;

type ZodIssueLike = {
  message: string;
  path: PropertyKey[];
  params?: { code?: unknown; max?: unknown; actual?: unknown };
};

/** Same code / field / details mapping the API returns for a failed Zod parse. */
export function validationFailure(error: { issues: ZodIssueLike[] }) {
  const issue = error.issues[0];
  if (!issue) return { code: "VALIDATION_ERROR" as const, message: "Invalid request" };

  const paramCode = issue.params?.code;
  const code =
    typeof paramCode === "string" ? paramCode : issue.path[0] === "category" ? "INVALID_CATEGORY" : "VALIDATION_ERROR";
  const field = issue.path.length > 0 ? issue.path.map(String).join(".") : undefined;
  const details =
    code === "NOTE_TOO_LONG" && typeof issue.params?.max === "number" && typeof issue.params.actual === "number"
      ? { max: issue.params.max, actual: issue.params.actual }
      : undefined;

  return { code, message: issue.message, field, details };
}
