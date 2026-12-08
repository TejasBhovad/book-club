import { useLayoutEffect, useRef } from "react";

type Option = { id: string; label: string; count: number };

export function FilterTabs({
  options,
  value,
  summary,
  onChange,
}: {
  options: Option[];
  value: string;
  summary: string;
  onChange: (id: string) => void;
}) {
  const mark = useRef<HTMLSpanElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const move = (animate: boolean) => {
    const pill = mark.current;
    const active = buttons.current.find((button) => button?.getAttribute("aria-checked") === "true");
    if (!pill || !active) return;
    if (!animate) {
      const previous = pill.style.transition;
      pill.style.transition = "none";
      pill.style.transform = `translateX(${active.offsetLeft}px)`;
      pill.style.width = `${active.offsetWidth}px`;
      void pill.offsetWidth;
      pill.style.transition = previous;
    } else {
      pill.style.transform = `translateX(${active.offsetLeft}px)`;
      pill.style.width = `${active.offsetWidth}px`;
    }
  };

  const animated = useRef(false);
  const signature = options.map((option) => `${option.id}:${option.count}`).join("|");
  useLayoutEffect(() => {
    move(animated.current);
    animated.current = true;
    const onResize = () => move(false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [value, signature]);

  return (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div
        role="radiogroup"
        aria-label="Category"
        className="relative flex gap-5 border-b border-hairline"
        onKeyDown={(event) => {
          const index = options.findIndex((option) => option.id === value);
          if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
          event.preventDefault();
          const next = event.key === "ArrowRight" ? index + 1 : index - 1;
          const option = options[(next + options.length) % options.length];
          if (!option) return;
          onChange(option.id);
          buttons.current[options.indexOf(option)]?.focus();
        }}
      >
        <span ref={mark} className="shelf-mark" aria-hidden="true" />
        {options.map((option, index) => (
          <button
            key={option.id}
            ref={(node) => {
              buttons.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={option.id === value}
            tabIndex={option.id === value ? 0 : -1}
            className={`relative flex h-11 items-center gap-2 border-0 bg-transparent px-0 text-[15px] font-medium ${option.id === value ? "text-ink" : "text-muted-ink"}`}
            onClick={() => {
              onChange(option.id);
              requestAnimationFrame(() => move(true));
            }}
          >
            {option.label}
            <span className="font-mono text-[12px] font-normal text-muted-ink tabular">{option.count}</span>
          </button>
        ))}
      </div>
      <p className="pb-2 font-mono text-[12px] text-muted-ink tabular">{summary}</p>
    </div>
  );
}
