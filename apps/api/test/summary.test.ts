import { CITED_TIME, bulletsFromSummary, clubQuestion } from "@bookclub/shared";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { summaryUsageId } from "../src/aiQuota.js";
import { env } from "../src/env.js";
import { AiUsage } from "../src/models/index.js";
import { createApp } from "../src/app.js";
import { clipToBullets } from "../src/routes/summary.js";

const app = createApp();

describe("summary", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("turns model text into at most five bullets", () => {
    expect(bulletsFromSummary("- One line.\n2. Two.\n* Three")).toEqual(["One line.", "Two.", "Three"]);
    expect(bulletsFromSummary(["1", "2", "3", "4", "5", "6"].map((n) => `- ${n}`).join("\n"))).toHaveLength(5);
    expect(bulletsFromSummary("Here is your summary:\n- **Twist** lands (00:03)\n  and lingers.")).toEqual([
      "Twist lands (00:03) and lingers.",
    ]);
  });

  it("keeps the club question as its own bullet and drops echoed [no time] tags", () => {
    const bullets = bulletsFromSummary(
      "- You loved the ending (00:04).\n- It suits space fans. (no time)\nTo raise at club: Why does trust come slowly?",
    );
    expect(bullets).toEqual(["You loved the ending (00:04).", "It suits space fans.", "To raise at club: Why does trust come slowly?"]);
    expect(clubQuestion(bullets[2]!)).toBe("Why does trust come slowly?");
    expect(clubQuestion(bullets[0]!)).toBeNull();
  });

  it("finds single times, ranges and lists in a bullet", () => {
    const cites = [..."a (00:03) b (00:03–00:04) c [01:10, 02:00]".matchAll(CITED_TIME)].map((m) => m[1]);
    expect(cites).toEqual(["00:03", "00:03–00:04", "01:10, 02:00"]);
  });

  it("stops forwarding text after the fifth bullet", () => {
    const five = ["a", "b", "c", "d", "e"].map((n) => `- ${n}`).join("\n");
    expect(clipToBullets(five, "\n- f\n", 5)).toBe("\n");
    expect(clipToBullets("- a\n", "- b\n", 5)).toBe("- b\n");
  });

  it("rejects a summary when the book or its notes are missing", async () => {
    const missing = await request(app).post("/api/books/nope/summary");
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe("BOOK_NOT_FOUND");

    const empty = await request(app).post("/api/books/project-hail-mary/summary");
    expect(empty.status).toBe(400);
    expect(empty.body.error.code).toBe("VALIDATION_ERROR");
    expect(empty.body.error.field).toBe("notes");
  });

  it("stops at the daily limit before calling the model", async () => {
    await request(app).post("/api/books/atomic-habits/notes").send({ body: "Make it obvious." });
    await AiUsage.create({
      _id: summaryUsageId(env.DEMO_READER_ID),
      count: env.AI_DAILY_LIMIT,
      createdAt: new Date(),
    });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const limited = await request(app).post("/api/books/atomic-habits/summary");
    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe("RATE_LIMITED");
    expect(limited.body.error.details.remaining).toBe(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("streams a summary and does not spend the quota when the model is down", async () => {
    await request(app).post("/api/books/klara-and-the-sun/notes").send({
      body: "She believes the sun can keep Josie alive.",
      timestampSec: 12,
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("down");
      }),
    );
    const failed = await request(app).post("/api/books/klara-and-the-sun/summary");
    expect(failed.status).toBe(502);
    expect(failed.body.error.code).toBe("AI_UPSTREAM_ERROR");
    const usage = await AiUsage.findById(summaryUsageId(env.DEMO_READER_ID));
    expect(usage?.count ?? 0).toBe(0);

    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            [
              `data: ${JSON.stringify({ choices: [{ delta: { content: "- Josie is watched over.\n- The sun is the only hope [00:12]." } }] })}\n\n`,
              "data: [DONE]\n\n",
            ].join(""),
            { status: 200, headers: { "Content-Type": "text/event-stream" } },
          ),
      ),
    );
    const streamed = await request(app).post("/api/books/klara-and-the-sun/summary");
    expect(streamed.status).toBe(200);
    expect(streamed.headers["content-type"]).toContain("text/event-stream");
    expect(streamed.text).toContain("event: done");
    expect(streamed.text).toContain("Josie is watched over.");

    const again = await request(app).post("/api/books/klara-and-the-sun/summary");
    expect(again.status).toBe(200);
    expect(again.text).toContain("event: done");
    const after = await AiUsage.findById(summaryUsageId(env.DEMO_READER_ID));
    expect(after?.count).toBe(1);
  });
});
