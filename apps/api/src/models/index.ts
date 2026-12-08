import { Schema, model, type InferSchemaType } from "mongoose";
import { CATEGORIES, NOTE_MAX, NOTE_TIMESTAMP_MAX_SEC } from "@bookclub/shared";

const bookSchema = new Schema(
  {
    _id: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    author: { type: String, required: true },
    category: { type: String, enum: CATEGORIES, required: true, index: true },
    blurb: { type: String, maxlength: 400, default: "" },
    coverUrl: String,
    videoUrl: { type: String, required: true },
    accent: { type: String, default: "#B4532A" },
    accentLight: { type: String, default: "#E07A4C" },
    order: { type: Number, default: 0 },
  },
  { timestamps: true, versionKey: false },
);
bookSchema.index({ category: 1, order: 1 });

const noteSchema = new Schema(
  {
    readerId: { type: String, required: true },
    bookId: { type: String, ref: "Book", required: true },
    body: {
      type: String,
      required: true,
      trim: true,
      validate: [
        {
          validator: (value: string) => value.length > 0,
          message: "NOTE_EMPTY",
        },
        {
          validator: (value: string) => [...value].length <= NOTE_MAX,
          message: "NOTE_TOO_LONG",
        },
      ],
    },
    timestampSec: {
      type: Number,
      default: null,
      validate: {
        validator: (value: number | null) =>
          value == null || (value >= 0 && value <= NOTE_TIMESTAMP_MAX_SEC),
        message: "INVALID_TIMESTAMP",
      },
    },
  },
  { timestamps: true, versionKey: false },
);
noteSchema.index({ readerId: 1, bookId: 1, createdAt: -1 });

const playbackSchema = new Schema(
  {
    readerId: { type: String, required: true },
    bookId: { type: String, ref: "Book", required: true },
    positionSec: { type: Number, min: 0, required: true },
    durationSec: { type: Number, min: 0 },
    furthestSec: { type: Number, min: 0 },
    completed: { type: Boolean },
  },
  { timestamps: { createdAt: false, updatedAt: true }, versionKey: false },
);
playbackSchema.index({ readerId: 1, bookId: 1 }, { unique: true });

const aiUsageSchema = new Schema(
  {
    _id: String,
    count: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false, collection: "ai_usage" },
);
aiUsageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 3 });

const summarySchema = new Schema(
  {
    readerId: { type: String, required: true },
    bookId: { type: String, required: true },
    notesHash: { type: String, required: true },
    bullets: {
      type: [String],
      validate: {
        validator: (bullets: string[]) => bullets.length <= 5,
        message: "SUMMARY_TOO_MANY_BULLETS",
      },
    },
    model: String,
  },
  { timestamps: true, versionKey: false },
);
summarySchema.index({ readerId: 1, bookId: 1 }, { unique: true });

export const Book = model("Book", bookSchema);
export const Note = model("Note", noteSchema);
export const Playback = model("Playback", playbackSchema);
export const AiUsage = model("AiUsage", aiUsageSchema);
export const Summary = model("Summary", summarySchema);

export type BookAttrs = InferSchemaType<typeof bookSchema>;
export type NoteAttrs = InferSchemaType<typeof noteSchema>;
export type PlaybackAttrs = InferSchemaType<typeof playbackSchema>;

export type BookDocument = {
  _id: string;
  title: string;
  author: string;
  category: (typeof CATEGORIES)[number];
  blurb?: string | null;
  coverUrl?: string | null;
  videoUrl: string;
  accent?: string | null;
  accentLight?: string | null;
  order?: number | null;
};
