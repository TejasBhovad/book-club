import { NOTE_MAX } from "@bookclub/shared";
import mongoose from "mongoose";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

const app = createApp();

describe("notes", () => {
  it("creates a note, rejects empty and oversized text, and accepts exactly 2000 characters", async () => {
    const created = await request(app)
      .post("/api/books/project-hail-mary/notes")
      .send({ body: "  The Rocky dialogue is the heart of it.  ", timestampSec: 12.5 });
    expect(created.status).toBe(201);
    expect(created.body.body).toBe("The Rocky dialogue is the heart of it.");
    expect(created.body.timestampSec).toBe(12.5);
    expect(created.body.bookId).toBe("project-hail-mary");

    const empty = await request(app).post("/api/books/project-hail-mary/notes").send({ body: "   " });
    expect(empty.status).toBe(400);
    expect(empty.body.error.code).toBe("NOTE_EMPTY");
    expect(empty.body.error.field).toBe("body");

    const tooLong = await request(app)
      .post("/api/books/project-hail-mary/notes")
      .send({ body: "a".repeat(NOTE_MAX + 1) });
    expect(tooLong.status).toBe(400);
    expect(tooLong.body.error.code).toBe("NOTE_TOO_LONG");
    expect(tooLong.body.error.details).toEqual({ max: NOTE_MAX, actual: NOTE_MAX + 1 });

    const exact = await request(app)
      .post("/api/books/project-hail-mary/notes")
      .send({ body: "a".repeat(NOTE_MAX) });
    expect(exact.status).toBe(201);
    expect(exact.body.body).toHaveLength(NOTE_MAX);

    const emoji = `${"a".repeat(NOTE_MAX - 1)}😀`;
    expect(emoji.length).toBe(NOTE_MAX + 1);
    const withEmoji = await request(app).post("/api/books/project-hail-mary/notes").send({ body: emoji });
    expect(withEmoji.status).toBe(201);
  });

  it("updates and deletes a note, and treats a bad id as not found", async () => {
    const created = await request(app)
      .post("/api/books/atomic-habits/notes")
      .send({ body: "Make it obvious.", timestampSec: 40 });
    const id = created.body.id as string;

    const patched = await request(app)
      .patch(`/api/books/atomic-habits/notes/${id}`)
      .send({ body: "Make it obvious, then make it easy." });
    expect(patched.status).toBe(200);
    expect(patched.body.body).toBe("Make it obvious, then make it easy.");
    expect(patched.body.timestampSec).toBe(40);

    const unpinned = await request(app)
      .patch(`/api/books/atomic-habits/notes/${id}`)
      .send({ timestampSec: null });
    expect(unpinned.status).toBe(200);
    expect(unpinned.body.timestampSec).toBeNull();

    const malformed = await request(app).patch("/api/books/atomic-habits/notes/not-an-id").send({ body: "nope" });
    expect(malformed.status).toBe(404);
    expect(malformed.body.error.code).toBe("NOTE_NOT_FOUND");

    const removed = await request(app).delete(`/api/books/atomic-habits/notes/${id}`);
    expect(removed.status).toBe(204);
    expect(removed.text).toBe("");

    const gone = await request(app).delete(`/api/books/atomic-habits/notes/${id}`);
    expect(gone.status).toBe(404);
    expect(gone.body.error.code).toBe("NOTE_NOT_FOUND");
  });

  it("lists newest notes first, and video order when asked", async () => {
    await request(app).post("/api/books/sapiens/notes").send({ body: "First", timestampSec: 30 });
    await request(app).post("/api/books/sapiens/notes").send({ body: "Second", timestampSec: 5 });
    await request(app).post("/api/books/sapiens/notes").send({ body: "Loose" });

    const newest = await request(app).get("/api/books/sapiens/notes");
    expect(newest.status).toBe(200);
    expect(newest.body.notes.map((note: { body: string }) => note.body)).toEqual(["Loose", "Second", "First"]);

    const byTime = await request(app).get("/api/books/sapiens/notes?sort=time");
    expect(byTime.body.notes.map((note: { body: string }) => note.body)).toEqual(["Second", "First", "Loose"]);
  });

  it("keeps a note after the connection drops and comes back", async () => {
    const created = await request(app)
      .post("/api/books/klara-and-the-sun/notes")
      .send({ body: "She believes the sun can keep Josie alive." });
    expect(created.status).toBe(201);
    const id = created.body.id as string;

    try {
      await mongoose.disconnect();
      await mongoose.connect(globalThis.__MONGO_URI__);
      const listed = await request(app).get("/api/books/klara-and-the-sun/notes");
      expect(listed.status).toBe(200);
      expect(listed.body.notes.map((note: { id: string }) => note.id)).toContain(id);
    } finally {
      if (mongoose.connection.readyState !== 1) {
        await mongoose.connect(globalThis.__MONGO_URI__);
      }
    }
  });
});
