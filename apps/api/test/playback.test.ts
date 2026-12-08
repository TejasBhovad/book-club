import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

const app = createApp();

describe("playback and request errors", () => {
  it("saves a playback position and returns it with the book", async () => {
    const saved = await request(app)
      .put("/api/books/the-midnight-library/playback")
      .send({ positionSec: 84, durationSec: 190 });
    expect(saved.status).toBe(200);
    expect(saved.body.positionSec).toBe(84);
    expect(saved.body.durationSec).toBe(190);

    const again = await request(app)
      .post("/api/books/the-midnight-library/playback/beacon")
      .send({ positionSec: 91 });
    expect(again.status).toBe(200);
    expect(again.body.positionSec).toBe(91);
    expect(again.body.durationSec).toBe(190);

    const book = await request(app).get("/api/books/the-midnight-library");
    expect(book.status).toBe(200);
    expect(book.body.playback.positionSec).toBe(91);
    expect(book.body.noteCount).toBe(0);

    const beacon = await request(app)
      .post("/api/books/the-midnight-library/playback/beacon")
      .set("Content-Type", "text/plain")
      .send(JSON.stringify({ positionSec: 12 }));
    expect(beacon.status).toBe(200);
    expect(beacon.body.positionSec).toBe(12);

    const negative = await request(app)
      .put("/api/books/the-midnight-library/playback")
      .send({ positionSec: -3 });
    expect(negative.status).toBe(400);
    expect(negative.body.error.code).toBe("VALIDATION_ERROR");
    expect(negative.body.error.field).toBe("positionSec");
  });

  it("tracks the furthest point and keeps a finished book finished", async () => {
    const path = "/api/books/sapiens/playback";
    const first = await request(app).put(path).send({ positionSec: 3, durationSec: 5 });
    expect(first.body.furthestSec).toBe(3);
    expect(first.body.completed).toBe(false);

    const ended = await request(app).put(path).send({ positionSec: 5, durationSec: 5, ended: true });
    expect(ended.body.completed).toBe(true);
    expect(ended.body.furthestSec).toBe(5);

    const rewound = await request(app).put(path).send({ positionSec: 1, durationSec: 5 });
    expect(rewound.body.positionSec).toBe(1);
    expect(rewound.body.furthestSec).toBe(5);
    expect(rewound.body.completed).toBe(true);

    const list = await request(app).get("/api/books");
    const sapiens = list.body.books.find((book: { id: string }) => book.id === "sapiens");
    expect(sapiens.playback).toMatchObject({ positionSec: 1, furthestSec: 5, completed: true });
  });

  it("rejects malformed JSON", async () => {
    const response = await request(app)
      .post("/api/books/sapiens/notes")
      .set("Content-Type", "application/json")
      .send('{"body":');
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_JSON");
  });

  it("returns JSON for an unknown route", async () => {
    const response = await request(app).get("/api/does-not-exist");
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });
});
