import type { Response } from "express";

type Schema<T> = { parse: (data: unknown) => T };

/** Check an outgoing payload against the shared Zod contract before it leaves. */
export function sendParsed<T>(res: Response, status: number, schema: Schema<T>, data: unknown) {
  res.status(status).json(schema.parse(data));
}
