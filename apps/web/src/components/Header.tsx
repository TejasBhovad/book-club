import { useState } from "react";
import { Link } from "react-router";
import { toggleTheme } from "@/lib/theme";

export function Header() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

  return (
    <header className="mx-auto flex w-full max-w-[1200px] items-center justify-between px-4 py-5 sm:px-6">
      <Link to="/" className="flex items-center gap-2 text-ink no-underline">
        <Bookmark />
        <span className="font-display text-[18px] font-medium tracking-[-0.01em] sm:text-[20px]">Book Club Notes</span>
      </Link>
      <div className="flex items-center gap-3">
        <span className="hidden items-center gap-2 sm:flex">
          <span className="grid size-[30px] place-items-center rounded-full bg-clay/12 font-mono text-[11px] text-accent-text">
            DR
          </span>
          <span className="text-[13px] text-muted-ink">Reading as Demo Reader</span>
        </span>
        <span className="hidden h-5 w-px bg-hairline sm:block" aria-hidden="true" />
        <button
          type="button"
          className="btn btn-ghost theme-toggle"
          aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
          title={dark ? "Switch to light theme" : "Switch to dark theme"}
          onClick={() => setDark(toggleTheme())}
        >
          <ThemeIcon dark={dark} />
        </button>
      </div>
    </header>
  );
}

function Bookmark() {
  return (
    <svg width="16" height="20" viewBox="0 0 16 20" aria-hidden="true" className="text-clay">
      <path d="M2 1.5h12a.5.5 0 0 1 .5.5v16.2a.4.4 0 0 1-.64.32L8 14.2l-5.86 4.32A.4.4 0 0 1 1.5 18.2V2a.5.5 0 0 1 .5-.5Z" fill="currentColor" />
    </svg>
  );
}

/** One icon that morphs: sun rays retract, a shadow disc slides over the core to carve a crescent. */
function ThemeIcon({ dark }: { dark: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="theme-icon" data-dark={dark}>
      <mask id="theme-moon-cut">
        <rect width="24" height="24" fill="white" />
        <circle className="theme-cut" cx="17.5" cy="6.5" r="7" fill="black" />
      </mask>
      <circle className="theme-core" cx="12" cy="12" r="8" fill="currentColor" mask="url(#theme-moon-cut)" />
      <g className="theme-rays" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
        {Array.from({ length: 8 }, (_, index) => (
          <line key={index} x1="12" y1="1.6" x2="12" y2="3.6" transform={`rotate(${index * 45} 12 12)`} />
        ))}
      </g>
      <g className="theme-stars" fill="currentColor">
        <path className="theme-star theme-star-1" d="M18 3l.55 1.45L20 5l-1.45.55L18 7l-.55-1.45L16 5l1.45-.55L18 3Z" />
        <path className="theme-star theme-star-2" d="M21.2 9.2l.35.9.9.35-.9.35-.35.9-.35-.9-.9-.35.9-.35.35-.9Z" />
      </g>
    </svg>
  );
}
