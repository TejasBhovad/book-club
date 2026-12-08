import { isValidObjectId } from "mongoose";
import type { RequestHandler } from "express";
import { noteResponseSchema, notesListSchema, type CreateNoteInput, type ListNotesQuery, type UpdateNoteInput } from "@bookclub/shared";
import { AppError } from "../errors.js";
import { sendParsed } from "../http.js";
import { Note } from "../models/index.js";
import { toNote } from "../serializers.js";

export const listNotes: RequestHandler = async (req, res) => {
  const { sort } = res.locals.query as ListNotesQuery;
  const notes = await Note.find({ readerId: req.readerId, bookId: req.book!._id });

  notes.sort((a, b) => {
    if (sort === "time") {
      if (a.timestampSec == null && b.timestampSec == null) return b.createdAt.getTime() - a.createdAt.getTime();
      if (a.timestampSec == null) return 1;
      if (b.timestampSec == null) return -1;
      return a.timestampSec - b.timestampSec || a.createdAt.getTime() - b.createdAt.getTime();
    }
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  sendParsed(res, 200, notesListSchema, { notes: notes.map(toNote) });
};

export const createNote: RequestHandler = async (req, res) => {
  const input = req.body as CreateNoteInput;
  const note = await Note.create({
    readerId: req.readerId,
    bookId: req.book!._id,
    body: input.body,
    timestampSec: input.timestampSec,
  });
  sendParsed(res, 201, noteResponseSchema, toNote(note));
};

export const updateNote: RequestHandler = async (req, res) => {
  const note = await findOwnedNote(routeParam(req.params.noteId), req.readerId, req.book!._id);
  const input = req.body as UpdateNoteInput;
  if (input.body !== undefined) note.body = input.body;
  if (input.timestampSec !== undefined) note.timestampSec = input.timestampSec;
  await note.save();
  sendParsed(res, 200, noteResponseSchema, toNote(note));
};

export const deleteNote: RequestHandler = async (req, res) => {
  const note = await findOwnedNote(routeParam(req.params.noteId), req.readerId, req.book!._id);
  await note.deleteOne();
  res.status(204).send();
};

function routeParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

async function findOwnedNote(noteId: string | undefined, readerId: string, bookId: string) {
  if (!noteId || !isValidObjectId(noteId)) {
    throw new AppError(404, "NOTE_NOT_FOUND", "Note not found");
  }
  const note = await Note.findOne({ _id: noteId, readerId, bookId });
  if (!note) throw new AppError(404, "NOTE_NOT_FOUND", "Note not found");
  return note;
}
