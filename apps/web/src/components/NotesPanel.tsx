import type { NoteResponse } from "@bookclub/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ApiClientError, createNote, deleteNote, updateNote } from "@/lib/api";
import { EmptyNotesArt, SparkIcon } from "./Art";
import { NoteCard } from "./NoteCard";
import { NoteComposer } from "./NoteComposer";
import { SortToggle } from "./SortToggle";
import { useToast } from "./Toasts";

export function NotesPanel({
  bookId,
  notes,
  sort,
  highlight,
  onSort,
  onSummarise,
}: {
  bookId: string;
  notes: NoteResponse[];
  sort: "newest" | "time";
  highlight: { id: string; at: number } | null;
  onSort: (sort: "newest" | "time") => void;
  onSummarise: () => void;
}) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [freshId, setFreshId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ["notes", bookId] });
    void queryClient.invalidateQueries({ queryKey: ["book", bookId] });
    void queryClient.invalidateQueries({ queryKey: ["books"] });
  }

  const create = useMutation({
    mutationFn: (input: { body: string; timestampSec: number | null }) => createNote(bookId, input),
    onSuccess: (note) => {
      setFreshId(note.id);
      setError(null);
      refresh();
    },
    onError: (reason) => setError(reason instanceof ApiClientError ? reason.message : "The note didn't save."),
  });

  const update = useMutation({
    mutationFn: (input: { noteId: string; body?: string; timestampSec?: number | null }) =>
      updateNote(bookId, input.noteId, {
        ...(input.body !== undefined ? { body: input.body } : {}),
        ...(input.timestampSec !== undefined ? { timestampSec: input.timestampSec } : {}),
      }),
    onSuccess: () => refresh(),
  });

  const remove = useMutation({
    mutationFn: (noteId: string) => deleteNote(bookId, noteId),
    onSuccess: () => refresh(),
  });

  return (
    <section className="flex flex-col lg:h-[min(760px,calc(100svh-96px))] overflow-hidden rounded-card border border-hairline bg-surface shadow-paper">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-3 border-b border-hairline px-5 py-4">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-[22px] leading-none font-medium text-ink">Notes</h2>
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-raised px-2 font-mono text-[12px] text-muted-ink tabular">
            {notes.length}
          </span>
        </div>
        <div className="flex w-full items-center justify-between gap-2 sm:ml-auto sm:w-auto sm:justify-end">
          <SortToggle value={sort} onChange={onSort} />
          <button
            type="button"
            className="btn btn-secondary summarise-btn"
            onClick={onSummarise}
            title={notes.length === 0 ? "Add a note first" : "Summarise your notes with AI"}
          >
            <SparkIcon className="text-accent-text" />
            Summarise
          </button>
        </div>
      </header>
      <NoteComposer
        key={bookId}
        bookId={bookId}
        pending={create.isPending}
        error={error}
        onSubmit={async (body, timestampSec) => {
          await create.mutateAsync({ body, timestampSec });
        }}
      />
      <div
        role="region"
        aria-label={`Your notes, ${notes.length} total`}
        tabIndex={0}
        className="flex-1 space-y-3 px-5 py-5 outline-none focus-visible:ring-2 focus-visible:ring-[var(--book)] focus-visible:ring-inset lg:overflow-auto lg:overscroll-contain"
      >
        {notes.length === 0 ? (
          <EmptyNotes />
        ) : (
          notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              fresh={note.id === freshId}
              flash={highlight?.id === note.id ? highlight.at : null}
              onSave={async (noteId, body, timestampSec) => {
                await update.mutateAsync({ noteId, body, timestampSec });
              }}
              onDelete={async (note) => {
                try {
                  await remove.mutateAsync(note.id);
                } catch {
                  return;
                }
                toast({
                  message: "Note deleted",
                  action: {
                    label: "Undo",
                    onClick: () => {
                      void createNote(bookId, { body: note.body, timestampSec: note.timestampSec }).then(() => refresh());
                    },
                  },
                });
              }}
            />
          ))
        )}
      </div>
    </section>
  );
}

function EmptyNotes() {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <EmptyNotesArt />
      <p className="mt-5 font-display text-[22px] text-ink">No notes yet</p>
      <p className="mx-auto mt-2 max-w-[300px] text-[14px] leading-relaxed text-muted-ink">
        Play the intro and jot down what stands out. Pin a note to jump back to that moment.
      </p>
    </div>
  );
}
