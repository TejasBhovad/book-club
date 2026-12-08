import type { ErrorCode } from "@bookclub/shared";
import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { AppError } from "../errors.js";

type IssueParams = { code?: unknown; max?: unknown; actual?: unknown };

export function validate(schema: ZodType, source: "body" | "query" = "body") {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(source === "query" ? req.query : req.body);
    if (!result.success) {
      next(errorFromZod(result.error.issues[0]));
      return;
    }
    if (source === "query") res.locals.query = result.data;
    else req.body = result.data;
    next();
  };
}

function errorFromZod(issue: { message: string; path: PropertyKey[]; code?: string; input?: unknown; params?: IssueParams } | undefined) {
  if (!issue) return new AppError(400, "VALIDATION_ERROR", "Invalid request");

  const paramCode = issue.params?.code;
  const code: ErrorCode | (string & {}) =
    typeof paramCode === "string"
      ? paramCode
      : issue.path[0] === "category"
        ? "INVALID_CATEGORY"
        : "VALIDATION_ERROR";

  const field = issue.path.length > 0 ? issue.path.map(String).join(".") : undefined;
  const details =
    code === "NOTE_TOO_LONG" && typeof issue.params?.max === "number" && typeof issue.params.actual === "number"
      ? { max: issue.params.max, actual: issue.params.actual }
      : undefined;

  return new AppError(400, code, issue.message, { field, details });
}
