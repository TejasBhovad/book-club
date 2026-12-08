import type { RequestHandler } from "express";
import type { PlaybackInput } from "@bookclub/shared";
import { Playback } from "../models/index.js";
import { toPlayback } from "../serializers.js";

export const savePlayback: RequestHandler = async (req, res) => {
  const input = req.body as PlaybackInput;
  const bookId = req.book!._id;
  const update: { positionSec: number; durationSec?: number } = { positionSec: input.positionSec };
  if (input.durationSec !== undefined) update.durationSec = input.durationSec;

  const playback = await Playback.findOneAndUpdate(
    { readerId: req.readerId, bookId },
    { $set: update },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true },
  );

  res.json(toPlayback(playback!));
};
