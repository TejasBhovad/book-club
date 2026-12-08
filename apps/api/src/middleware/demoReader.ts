import type { RequestHandler } from "express";
import { env } from "../env.js";

export const demoReader: RequestHandler = (req, _res, next) => {
  req.readerId = env.DEMO_READER_ID;
  next();
};
