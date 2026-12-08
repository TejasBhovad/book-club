import { Link } from "react-router";
import { ShelfGapArt } from "./Art";

export function ErrorState({
  title,
  message,
  id,
  onRetry,
}: {
  title: string;
  message: string;
  id?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-6 py-20 text-center">
      <ShelfGapArt />
      <h1 className="mt-6 font-display text-[28px] font-normal text-ink">{title}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted-ink">{message}</p>
      {id ? <p className="mt-3 rounded-full bg-raised px-3 py-1 font-mono text-[12px] text-ink">{id}</p> : null}
      <div className="mt-6">
        {onRetry ? (
          <button type="button" className="btn btn-neutral" onClick={onRetry}>
            Try again
          </button>
        ) : (
          <Link to="/" className="btn btn-neutral no-underline">
            Back to the shelf
          </Link>
        )}
      </div>
    </div>
  );
}

export function OfflineBanner() {
  return (
    <div className="bg-raised px-4 py-2 text-center text-[13px] text-ink">
      You are offline. Notes and playback will save once the connection is back.
    </div>
  );
}
