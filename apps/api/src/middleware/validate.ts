import { validationFailure } from "@bookclub/shared";
import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors.js";

type Parser = {
  safeParse: (data: unknown) => { success: true; data: unknown } | { success: false; error: { issues: Parameters<typeof validationFailure>[0]["issues"] } };
};

export function validate(schema: Parser, source: "body" | "query" = "body") {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(source === "query" ? req.query : req.body);
    if (!result.success) {
      const failure = validationFailure(result.error);
      next(new AppError(400, failure.code, failure.message, { field: failure.field, details: failure.details }));
      return;
    }
    if (source === "query") res.locals.query = result.data;
    else req.body = result.data;
    next();
  };
}
