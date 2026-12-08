import request from "supertest";
import { beforeAll } from "vitest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

const app = createApp();

describe("books", () => {
  beforeAll(() => {
    expect(globalThis.__MONGO_URI__).toBeTruthy();
  });

  it("lists the five seeded books and filters by category", async () => {
    const all = await request(app).get("/api/books");
    expect(all.status).toBe(200);
    expect(all.body.books).toHaveLength(5);
    expect(all.body.books.map((book: { id: string }) => book.id)).toEqual([
      "project-hail-mary",
      "the-midnight-library",
      "klara-and-the-sun",
      "atomic-habits",
      "sapiens",
    ]);

    const fiction = await request(app).get("/api/books?category=fiction");
    expect(fiction.status).toBe(200);
    expect(fiction.body.books).toHaveLength(3);
    expect(fiction.body.books.every((book: { category: string }) => book.category === "fiction")).toBe(true);

    const poetry = await request(app).get("/api/books?category=poetry");
    expect(poetry.status).toBe(400);
    expect(poetry.body.error.code).toBe("INVALID_CATEGORY");
  });

  it("stays at five books when seed runs twice", async () => {
    const { seedBooks } = await import("../src/seed.js");
    await seedBooks();
    const again = await request(app).get("/api/books");
    expect(again.body.books).toHaveLength(5);
  });

  it("returns 404 for an unknown book on read and on note create", async () => {
    const missing = await request(app).get("/api/books/nope");
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe("BOOK_NOT_FOUND");

    const note = await request(app).post("/api/books/nope/notes").send({ body: "hello" });
    expect(note.status).toBe(404);
    expect(note.body.error.code).toBe("BOOK_NOT_FOUND");
  });

  it("reports database health", async () => {
    const health = await request(app).get("/api/health");
    expect(health.status).toBe(200);
    expect(health.body).toEqual({ ok: true, db: "up" });
  });
});
