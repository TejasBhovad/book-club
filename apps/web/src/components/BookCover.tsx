import { useState } from "react";
import type { BookSummary } from "@bookclub/shared";

export function BookCover({ book, className = "" }: { book: BookSummary; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!book.coverUrl || failed) {
    return (
      <div
        className={`cover-img grid aspect-[2/3] place-items-end rounded-l-[2px] rounded-r-[4px] p-3 text-left shadow-cover ${className}`}
        style={{ background: book.accent, color: "#F6EEDD" }}
      >
        <span className="font-display text-[18px] leading-tight">{book.title}</span>
      </div>
    );
  }
  return (
    <img
      src={book.coverUrl}
      alt=""
      className={`cover-img aspect-[2/3] w-full rounded-l-[2px] rounded-r-[4px] object-cover shadow-cover ${className}`}
      onError={() => setFailed(true)}
    />
  );
}
