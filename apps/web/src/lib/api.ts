import {
  apiErrorSchema,
  bookDetailSchema,
  booksListSchema,
  createNoteInput,
  healthSchema,
  noteResponseSchema,
  notesListSchema,
  playbackInput,
  playbackStateSchema,
  summaryEventSchema,
  updateNoteInput,
  type CreateNoteInput,
  type PlaybackInput,
  type SummaryEvent,
  type UpdateNoteInput,
} from "@bookclub/shared";

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly field?: string;
  readonly details?: Record<string, unknown>;

  constructor(
    status: number,
    body: { code: string; message: string; field?: string; details?: Record<string, unknown> },
  ) {
    super(body.message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = body.code;
    this.field = body.field;
    this.details = body.details;
  }
}

export function isOfflineError(error: unknown) {
  return error instanceof TypeError;
}

async function request<T>(path: string, schema: { parse: (data: unknown) => T }, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  const text = await response.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      throw new ApiClientError(response.status, { code: "INVALID_JSON", message: "The server returned an unreadable response." });
    }
  }
  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(json);
    if (parsed.success) throw new ApiClientError(response.status, parsed.data.error);
    throw new ApiClientError(response.status, { code: "INTERNAL_ERROR", message: "Something went wrong." });
  }
  return schema.parse(json);
}

export function getHealth() {
  return fetch("/api/health")
    .then((response) => response.json())
    .then((json) => healthSchema.parse(json));
}

export function listBooks(category?: string) {
  const query = category ? `?${new URLSearchParams({ category })}` : "";
  return request(`/api/books${query}`, booksListSchema);
}

export function getBook(bookId: string) {
  return request(`/api/books/${bookId}`, bookDetailSchema);
}

export function listNotes(bookId: string, sort?: "time") {
  const query = sort === "time" ? "?sort=time" : "";
  return request(`/api/books/${bookId}/notes${query}`, notesListSchema);
}

export function createNote(bookId: string, input: CreateNoteInput) {
  return request(`/api/books/${bookId}/notes`, noteResponseSchema, {
    method: "POST",
    body: JSON.stringify(createNoteInput.parse(input)),
  });
}

export function updateNote(bookId: string, noteId: string, input: UpdateNoteInput) {
  return request(`/api/books/${bookId}/notes/${noteId}`, noteResponseSchema, {
    method: "PATCH",
    body: JSON.stringify(updateNoteInput.parse(input)),
  });
}

export function deleteNote(bookId: string, noteId: string) {
  return request(`/api/books/${bookId}/notes/${noteId}`, { parse: () => undefined }, { method: "DELETE" });
}

export function savePlayback(bookId: string, input: PlaybackInput, options: { keepalive?: boolean } = {}) {
  return request(`/api/books/${bookId}/playback`, playbackStateSchema, {
    method: "PUT",
    body: JSON.stringify(playbackInput.parse(input)),
    // keepalive lets the save finish even if the reader navigates away mid-request.
    keepalive: options.keepalive,
  });
}

export function savePlaybackBeacon(bookId: string, input: PlaybackInput) {
  const body = JSON.stringify(playbackInput.parse(input));
  const blob = new Blob([body], { type: "text/plain" });
  navigator.sendBeacon(`/api/books/${bookId}/playback/beacon`, blob);
}

export async function streamSummary(
  bookId: string,
  signal: AbortSignal,
  onEvent: (event: SummaryEvent) => void,
  options: { fresh?: boolean } = {},
) {
  const response = await fetch(`/api/books/${bookId}/summary${options.fresh ? "?fresh=1" : ""}`, {
    method: "POST",
    signal,
    headers: { Accept: "text/event-stream" },
  });
  const type = response.headers.get("content-type") ?? "";
  if (!response.ok || !type.includes("text/event-stream") || !response.body) {
    const json: unknown = await response.json().catch(() => null);
    const parsed = apiErrorSchema.safeParse(json);
    if (parsed.success) throw new ApiClientError(response.status, parsed.data.error);
    throw new ApiClientError(response.status || 502, {
      code: "AI_UPSTREAM_ERROR",
      message: "The AI service didn't respond. This didn't use one of your summaries.",
    });
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() ?? "";
    for (const chunk of chunks) {
      const eventName = chunk.match(/^event:\s*(.+)$/m)?.[1]?.trim();
      const data = chunk
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trim())
        .join("\n");
      if (!eventName || !data) continue;
      onEvent(summaryEventSchema.parse({ event: eventName, data: JSON.parse(data) }));
    }
  }
}
