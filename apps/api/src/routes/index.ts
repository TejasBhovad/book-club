import {
  bookDetailSchema,
  booksListSchema,
  createNoteInput,
  healthSchema,
  listBooksQuery,
  listNotesQuery,
  playbackInput,
  updateNoteInput,
  type ListBooksQuery,
} from "@bookclub/shared";
import express, { type NextFunction, type Request, type Response, Router } from "express";
import mongoose from "mongoose";
import { AppError } from "../errors.js";
import { sendParsed } from "../http.js";
import { validate } from "../middleware/validate.js";
import { Book, Note, Playback } from "../models/index.js";
import { toBookDetail } from "../serializers.js";
import { createNote, deleteNote, listNotes, updateNote } from "./notes.js";
import { savePlayback } from "./playback.js";
import { streamSummary } from "./summary.js";

export const apiRouter = Router();

apiRouter.get("/health", async (_req, res) => {
  let db: "up" | "down" = mongoose.connection.readyState === 1 ? "up" : "down";
  if (db === "up" && mongoose.connection.db) {
    try {
      await mongoose.connection.db.admin().ping();
    } catch {
      db = "down";
    }
  }
  sendParsed(res, db === "up" ? 200 : 503, healthSchema, { ok: db === "up", db });
});

apiRouter.get("/books", validate(listBooksQuery, "query"), async (req, res) => {
  const { category } = res.locals.query as ListBooksQuery;
  const books = await Book.find(category ? { category } : {}).sort({ order: 1 });
  sendParsed(res, 200, booksListSchema, { books: await withReaderState(req, books) });
});

apiRouter.param("bookId", async (req, _res, next, bookId) => {
  try {
    const book = await Book.findById(bookId);
    if (!book) throw new AppError(404, "BOOK_NOT_FOUND", "Book not found");
    req.book = book;
    next();
  } catch (error) {
    next(error);
  }
});

apiRouter.get("/books/:bookId", async (req, res) => {
  const [detail] = await withReaderState(req, [req.book!]);
  sendParsed(res, 200, bookDetailSchema, detail);
});

apiRouter.get("/books/:bookId/notes", validate(listNotesQuery, "query"), listNotes);
apiRouter.post("/books/:bookId/notes", validate(createNoteInput), createNote);
apiRouter.patch("/books/:bookId/notes/:noteId", validate(updateNoteInput), updateNote);
apiRouter.delete("/books/:bookId/notes/:noteId", deleteNote);

apiRouter.put("/books/:bookId/playback", validate(playbackInput), savePlayback);
apiRouter.post(
  "/books/:bookId/playback/beacon",
  express.text({ type: "text/plain", limit: "16kb" }),
  parseBeaconBody,
  validate(playbackInput),
  savePlayback,
);

apiRouter.post("/books/:bookId/summary", streamSummary);

async function withReaderState(req: Request, books: NonNullable<Request["book"]>[]) {
  const ids = books.map((book) => book._id);
  const [counts, playbacks] = await Promise.all([
    Note.aggregate<{ _id: string; count: number }>([
      { $match: { readerId: req.readerId, bookId: { $in: ids } } },
      { $group: { _id: "$bookId", count: { $sum: 1 } } },
    ]),
    Playback.find({ readerId: req.readerId, bookId: { $in: ids } }),
  ]);
  const countById = new Map(counts.map((row) => [String(row._id), row.count]));
  const playbackById = new Map(playbacks.map((row) => [row.bookId, row]));
  return books.map((book) => toBookDetail(book, countById.get(book._id) ?? 0, playbackById.get(book._id) ?? null));
}

function parseBeaconBody(req: Request, _res: Response, next: NextFunction) {
  if (typeof req.body !== "string") {
    next();
    return;
  }
  try {
    req.body = req.body.length > 0 ? JSON.parse(req.body) : {};
    next();
  } catch {
    next(new AppError(400, "INVALID_JSON", "Request body is not valid JSON"));
  }
}
