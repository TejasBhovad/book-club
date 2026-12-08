import { Router } from "express";
import {
  createNoteInput,
  listBooksQuery,
  listNotesQuery,
  playbackInput,
  updateNoteInput,
  type ListBooksQuery,
} from "@bookclub/shared";
import mongoose from "mongoose";
import { AppError } from "../errors.js";
import { validate } from "../middleware/validate.js";
import { Book, Note, Playback } from "../models/index.js";
import { toBook, toPlayback } from "../serializers.js";
import { createNote, deleteNote, listNotes, updateNote } from "./notes.js";
import { savePlayback } from "./playback.js";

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
  res.status(db === "up" ? 200 : 503).json({ ok: db === "up", db });
});

apiRouter.get("/books", validate(listBooksQuery, "query"), async (req, res) => {
  const { category } = res.locals.query as ListBooksQuery;
  const books = await Book.find(category ? { category } : {}).sort({ order: 1 });
  res.json({ books: books.map(toBook) });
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
  const bookId = req.book!._id;
  const [noteCount, playback] = await Promise.all([
    Note.countDocuments({ readerId: req.readerId, bookId }),
    Playback.findOne({ readerId: req.readerId, bookId }),
  ]);
  res.json({
    ...toBook(req.book!),
    noteCount,
    playback: playback ? toPlayback(playback) : null,
  });
});

apiRouter.get("/books/:bookId/notes", validate(listNotesQuery, "query"), listNotes);
apiRouter.post("/books/:bookId/notes", validate(createNoteInput), createNote);
apiRouter.patch("/books/:bookId/notes/:noteId", validate(updateNoteInput), updateNote);
apiRouter.delete("/books/:bookId/notes/:noteId", deleteNote);

apiRouter.put("/books/:bookId/playback", validate(playbackInput), savePlayback);
apiRouter.post("/books/:bookId/playback/beacon", validate(playbackInput), savePlayback);
