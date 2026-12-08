import type { RequestHandler } from "express";
import { playbackStateSchema, type PlaybackInput } from "@bookclub/shared";
import { sendParsed } from "../http.js";
import { Playback } from "../models/index.js";
import { toPlayback } from "../serializers.js";

/** Within this many seconds of the end counts as finished (players often stop a few frames short). */
const END_SLACK_SEC = 1;

export const savePlayback: RequestHandler = async (req, res) => {
  const input = req.body as PlaybackInput;
  const bookId = req.book!._id;
  const finished =
    input.ended === true ||
    (input.durationSec !== undefined && input.positionSec >= input.durationSec - END_SLACK_SEC);

  const set: { positionSec: number; durationSec?: number; completed?: boolean } = {
    positionSec: input.positionSec,
  };
  if (input.durationSec !== undefined) set.durationSec = input.durationSec;
  // Only ever flip `completed` on: rewatching a finished book keeps it finished.
  if (finished) set.completed = true;

  const playback = await Playback.findOneAndUpdate(
    { readerId: req.readerId, bookId },
    { $set: set, $max: { furthestSec: input.positionSec } },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true },
  );

  sendParsed(res, 200, playbackStateSchema, toPlayback(playback!));
};
