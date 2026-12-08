import type { ErrorCode } from "@bookclub/shared";

type ErrorExtra = {
  field?: string;
  details?: Record<string, unknown>;
};

export class AppError extends Error {
  readonly status: number;
  readonly code: ErrorCode | (string & {});
  readonly field?: string;
  readonly details?: Record<string, unknown>;

  constructor(status: number, code: ErrorCode | (string & {}), message: string, extra?: ErrorExtra) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.field = extra?.field;
    this.details = extra?.details;
  }
}
