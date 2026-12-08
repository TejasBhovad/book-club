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

    const negative = await request(app)
      .put("/api/books/the-midnight-library/playback")
      .send({ positionSec: -3 });
    expect(negative.status).toBe(400);
    expect(negative.body.error.code).toBe("VALIDATION_ERROR");
    expect(negative.body.error.field).toBe("positionSec");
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
