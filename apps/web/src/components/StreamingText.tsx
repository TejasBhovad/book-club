import { useEffect, useState } from "react";

export function StreamingText({ text, live }: { text: string; live: boolean }) {
  const words = text.trim() ? text.trim().split(/\s+/) : [];
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (shown >= words.length) return;
    const gap = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--stream-gap")) || 60;
    const timer = window.setTimeout(() => setShown((count) => count + 1), gap);
    return () => window.clearTimeout(timer);
  }, [shown, words.length]);

  return (
    <p className="t-stream text-[15px] leading-[1.55] text-ink-2">
      {words.map((word, index) => (
        <span key={index}>
          <span className={index < shown ? "t-stream-w is-in" : "t-stream-w"}>{word}</span>
          {index < words.length - 1 ? " " : null}
        </span>
      ))}
      {live ? <span className="ml-1 inline-block h-[1em] w-0.5 translate-y-px bg-book" aria-hidden="true" /> : null}
    </p>
  );
}
