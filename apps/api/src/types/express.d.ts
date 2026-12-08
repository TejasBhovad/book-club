import type { BookDocument } from "../models/index.js";

declare global {
  namespace Express {
    interface Request {
      readerId: string;
      book?: BookDocument;
    }
  }
}

export {};
