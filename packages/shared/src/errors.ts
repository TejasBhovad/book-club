export const ERROR_CODES = [
  "NOTE_EMPTY",
  "NOTE_TOO_LONG",
  "VALIDATION_ERROR",
  "INVALID_CATEGORY",
  "INVALID_JSON",
  "BOOK_NOT_FOUND",
  "NOTE_NOT_FOUND",
  "NOT_FOUND",
  "RATE_LIMITED",
  "AI_UPSTREAM_ERROR",
  "INTERNAL_ERROR",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export type ApiErrorBody = {
  error: {
    code: ErrorCode | (string & {});
    message: string;
    field?: string;
    details?: Record<string, unknown>;
  };
};
