import { useLayoutEffect, useRef } from "react";

const OPTIONS = [
  { id: "newest", label: "Newest" },
  { id: "time", label: "Video order" },
] as const;

export function SortToggle({ value, onChange }: { value: "newest" | "time"; onChange: (value: "newest" | "time") => void }) {
  const pill = useRef<HTMLSpanElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const moveTo = (tab: HTMLButtonElement, animate: boolean) => {
    const marker = pill.current;
    if (!marker) return;
    if (!animate) {
      const previous = marker.style.transition;
      marker.style.transition = "none";
      marker.style.transform = `translateX(${tab.offsetLeft}px)`;
      marker.style.width = `${tab.offsetWidth}px`;
      void marker.offsetWidth;
      marker.style.transition = previous;
    } else {
      marker.style.transform = `translateX(${tab.offsetLeft}px)`;
      marker.style.width = `${tab.offsetWidth}px`;
    }
  };

  useLayoutEffect(() => {
    const active = tabs.current.find((tab) => tab?.getAttribute("aria-pressed") === "true");
    if (active) moveTo(active, false);
    const onResize = () => {
      const current = tabs.current.find((tab) => tab?.getAttribute("aria-pressed") === "true");
      if (current) moveTo(current, false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <div className="t-tabs notes-sort" role="group" aria-label="Sort notes">
      <span ref={pill} className="t-tabs-pill" aria-hidden="true" />
      {OPTIONS.map((option, index) => (
        <button
          key={option.id}
          ref={(node) => {
            tabs.current[index] = node;
          }}
          type="button"
          className="t-tab"
          aria-pressed={value === option.id}
          onClick={(event) => {
            onChange(option.id);
            moveTo(event.currentTarget, true);
          }}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
