/**
 * Hand-drawn, animated SVG illustrations for the Reading Room.
 * All motion lives in art.css and switches off under prefers-reduced-motion.
 */

/** Summary loader: an open book whose pages turn while lines write themselves and sparks rise. */
export function SummaryLoaderArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 168 120" width="168" height="120" fill="none" aria-hidden="true" className={`art-loader ${className}`}>
      {/* sparks */}
      <g className="art-spark art-spark-1" style={{ transformOrigin: "52px 22px" }}>
        <path d="M52 14l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6Z" fill="var(--book-light, var(--accent-clay))" />
      </g>
      <g className="art-spark art-spark-2" style={{ transformOrigin: "120px 16px" }}>
        <path d="M120 10l1.4 4.6 4.6 1.4-4.6 1.4L120 22l-1.4-4.6L114 16l4.6-1.4L120 10Z" fill="var(--accent-clay)" />
      </g>
      <g className="art-spark art-spark-3" style={{ transformOrigin: "88px 8px" }}>
        <path d="M88 4l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z" fill="currentColor" />
      </g>

      <g className="art-float">
      {/* book */}
      <path d="M84 40c-14-8-38-10-60-4v66c22-6 46-4 60 4V40Z" fill="var(--surface)" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M84 40c14-8 38-10 60-4v66c-22-6-46-4-60 4V40Z" fill="var(--surface)" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M84 40v66" stroke="currentColor" strokeWidth="1.6" />

      {/* lines writing on the left page */}
      <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.55">
        <path className="art-write art-write-1" d="M34 52h38" pathLength={1} />
        <path className="art-write art-write-2" d="M34 62h32" pathLength={1} />
        <path className="art-write art-write-3" d="M34 72h36" pathLength={1} />
        <path className="art-write art-write-4" d="M34 82h22" pathLength={1} />
      </g>
      {/* bullets appearing on the right page */}
      <g fill="var(--accent-clay)">
        <circle className="art-dot art-dot-1" cx="98" cy="54" r="2" />
        <circle className="art-dot art-dot-2" cx="98" cy="66" r="2" />
        <circle className="art-dot art-dot-3" cx="98" cy="78" r="2" />
      </g>
      <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.35">
        <path className="art-write art-write-5" d="M106 54h28" pathLength={1} />
        <path className="art-write art-write-6" d="M106 66h22" pathLength={1} />
        <path className="art-write art-write-7" d="M106 78h26" pathLength={1} />
      </g>

      {/* turning page, hinged on the spine */}
      <path
        className="art-turn"
        d="M84 40c14-8 38-10 60-4v66c-22-6-46-4-60 4V40Z"
        fill="var(--raised)"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        style={{ transformOrigin: "84px 70px" }}
      />

      {/* ribbon */}
      <path className="art-ribbon" d="M90 104v12l3-3 3 3v-12" fill="var(--accent-clay)" style={{ transformOrigin: "93px 104px" }} />
      </g>
    </svg>
  );
}

/** Eight-ray ink star that breathes ray by ray: the "thinking" caret on the bullet being written. */
export function InkStar({ size = 14, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className={`ink-star ${className}`}>
      {Array.from({ length: 8 }, (_, index) => (
        <g key={index} transform={`rotate(${index * 45} 12 12)`}>
          <rect x="11" y="2" width="2" height="8" rx="1" fill="currentColor" className="ink-star-ray" style={{ animationDelay: `${index * 110}ms` }} />
        </g>
      ))}
    </svg>
  );
}

/** Sparkle for the Summarise button; twinkles on hover. */
export function SparkIcon({ className = "" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className={`spark-icon ${className}`}>
      <path className="spark-main" d="M7 1.5l1.2 4.3L12.5 7 8.2 8.2 7 12.5 5.8 8.2 1.5 7l4.3-1.2L7 1.5Z" fill="currentColor" />
      <path className="spark-mini" d="M13 10.5l.6 1.9 1.9.6-1.9.6-.6 1.9-.6-1.9-1.9-.6 1.9-.6.6-1.9Z" fill="currentColor" />
    </svg>
  );
}

/** Empty notes: an open notebook, a pencil writing its first line, the ribbon swaying. */
export function EmptyNotesArt() {
  return (
    <svg viewBox="0 0 140 96" width="140" height="96" fill="none" aria-hidden="true" className="art-empty text-muted-ink">
      <ellipse cx="70" cy="88" rx="52" ry="4" fill="currentColor" opacity="0.12" />
      <g className="art-float">
      <path d="M70 18c-12-7-32-8-50-3v62c18-5 38-4 50 3V18Z" fill="var(--surface)" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M70 18c12-7 32-8 50-3v62c-18-5-38-4-50 3V18Z" fill="var(--surface)" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M70 18v62" stroke="currentColor" strokeWidth="1.5" />
      <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity="0.35">
        <path d="M30 30h28M30 39h24M30 48h27M30 57h18" />
      </g>
      <path
        className="art-pencil-line"
        d="M80 32c1.75-2.2 3.5-2.2 5.25 0s3.5 2.2 5.25 0 3.5-2.2 5.25 0 3.5 2.2 5.25 0 3.5-2.2 7 0"
        stroke="var(--accent-clay)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        pathLength={1}
      />
      <g className="art-pencil">
        <g className="art-pencil-wobble">
        <g transform="translate(80 32) rotate(35)">
          <path d="M0 0 -4 -9h8L0 0Z" fill="#E9D6B8" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />
          <path d="M0 0-1.6-3.6h3.2L0 0Z" fill="currentColor" />
          <rect x="-4" y="-33" width="8" height="24" fill="var(--accent-clay)" />
          <path d="M0-33v24" stroke="rgba(0,0,0,0.18)" strokeWidth="1" />
          <rect x="-4" y="-37" width="8" height="4" fill="currentColor" opacity="0.6" />
          <rect x="-4" y="-42" width="8" height="5.5" rx="2" fill="#D98C82" />
        </g>
        </g>
      </g>
      <path className="art-ribbon" d="M94 78v14l3.5-3.5L101 92V78" fill="var(--accent-clay)" style={{ transformOrigin: "97.5px 78px" }} />
      </g>
    </svg>
  );
}

/** Not-found / error: a shelf with a gap; the neighbour leans in, the missing book pulses as a ghost. */
export function ShelfGapArt() {
  return (
    <svg viewBox="0 0 140 80" width="140" height="80" fill="none" aria-hidden="true" className="art-shelf text-muted-ink">
      <path d="M8 64h124" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M14 68h112" stroke="currentColor" strokeWidth="1" opacity="0.3" />
      <rect x="18" y="30" width="15" height="34" rx="1.5" fill="var(--surface)" stroke="currentColor" strokeWidth="1.4" />
      <rect x="35" y="22" width="13" height="42" rx="1.5" fill="var(--accent-clay)" opacity="0.85" />
      <rect className="art-lean" x="50" y="27" width="14" height="37" rx="1.5" fill="var(--surface)" stroke="currentColor" strokeWidth="1.4" style={{ transformOrigin: "64px 64px" }} />
      <rect className="art-ghost" x="68" y="24" width="15" height="40" rx="1.5" stroke="var(--accent-clay)" strokeWidth="1.4" strokeDasharray="3 3" />
      <rect x="87" y="26" width="14" height="38" rx="1.5" fill="var(--surface)" stroke="currentColor" strokeWidth="1.4" />
      <rect x="103" y="34" width="14" height="30" rx="1.5" fill="currentColor" opacity="0.25" />
      <path className="art-q" d="M73 12c0-3 2.5-5 5-5s5 2 5 4.5c0 3-4 3.5-4 6.5M79 21.5v.5" stroke="var(--accent-clay)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** Daily limit: a crescent moon with stars blinking: come back tomorrow. */
export function RestingArt() {
  return (
    <svg viewBox="0 0 120 80" width="120" height="80" fill="none" aria-hidden="true" className="art-rest text-muted-ink">
      <path className="art-moon" d="M66 14a26 26 0 1 0 22 40 22 22 0 1 1-22-40Z" fill="var(--raised)" stroke="currentColor" strokeWidth="1.5" style={{ transformOrigin: "60px 40px" }} />
      <path className="art-spark art-spark-1" d="M96 16l1.5 4.5L102 22l-4.5 1.5L96 28l-1.5-4.5L90 22l4.5-1.5L96 16Z" fill="var(--accent-clay)" style={{ transformOrigin: "96px 22px" }} />
      <path className="art-spark art-spark-2" d="M24 18l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z" fill="currentColor" style={{ transformOrigin: "24px 22px" }} />
      <path className="art-spark art-spark-3" d="M100 56l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z" fill="currentColor" style={{ transformOrigin: "100px 60px" }} />
    </svg>
  );
}

/** Small page-turning book for the "waking the server" line. */
export function PageTurnIcon({ className = "" }: { className?: string }) {
  return (
    <svg width="20" height="18" viewBox="0 0 20 18" fill="none" aria-hidden="true" className={`art-pageturn shrink-0 ${className}`}>
      <path d="M10 4C7.5 2.5 4.5 2.2 2 3v11c2.5-.8 5.5-.5 8 1V4Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M10 4c2.5-1.5 5.5-1.8 8-1v11c-2.5-.8-5.5-.5-8 1V4Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path
        className="art-turn"
        d="M10 4c2.5-1.5 5.5-1.8 8-1v11c-2.5-.8-5.5-.5-8 1V4Z"
        fill="var(--paper)"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
        style={{ transformOrigin: "10px 9px" }}
      />
    </svg>
  );
}

/** Spinner for video buffering: a ring with a book-accent arc. */
export function RingSpinner({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" className="ring-spinner">
      <circle cx="20" cy="20" r="16" stroke="rgba(246,241,231,0.25)" strokeWidth="3" fill="none" />
      <circle cx="20" cy="20" r="16" stroke="var(--book-light)" strokeWidth="3" fill="none" strokeLinecap="round" strokeDasharray="30 100" />
    </svg>
  );
}
