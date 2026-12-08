import type { BookDetail, BookSummary, NoteResponse, PlaybackState } from "@bookclub/shared";

type BookShape = {
  _id: string;
  title: string;
  author: string;
  category: string;
  blurb?: string | null;
  coverUrl?: string | null;
  videoUrl: string;
  accent?: string | null;
  accentLight?: string | null;
  order?: number | null;
};

type NoteShape = {
  _id: unknown;
  bookId: string;
  body: string;
  timestampSec?: number | null;
  createdAt: Date;
  updatedAt: Date;
};

type PlaybackShape = {
  positionSec: number;
  durationSec?: number | null;
  furthestSec?: number | null;
  completed?: boolean | null;
  updatedAt: Date;
};

export function toBook(book: BookShape): BookSummary {
  return {
    id: book._id,
    title: book.title,
    author: book.author,
    category: book.category as BookSummary["category"],
    blurb: book.blurb ?? "",
    coverUrl: book.coverUrl ?? null,
    videoUrl: book.videoUrl,
    accent: book.accent ?? "#B4532A",
    accentLight: book.accentLight || book.accent || "#E07A4C",
    order: book.order ?? 0,
  };
}

export function toBookDetail(
  book: BookShape,
  noteCount: number,
  playback: PlaybackShape | null,
): BookDetail {
  return {
    ...toBook(book),
    noteCount,
    playback: playback ? toPlayback(playback) : null,
  };
}

export function toNote(note: NoteShape): NoteResponse {
  return {
    id: String(note._id),
    bookId: note.bookId,
    body: note.body,
    timestampSec: note.timestampSec ?? null,
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
  };
}

export function toPlayback(playback: PlaybackShape): PlaybackState {
  return {
    positionSec: playback.positionSec,
    durationSec: playback.durationSec ?? null,
    furthestSec: Math.max(playback.furthestSec ?? 0, playback.positionSec),
    completed: playback.completed ?? false,
    updatedAt: playback.updatedAt.toISOString(),
  };
}
