import { useEffect, useRef } from "react";

export function ThinkingLine({ states }: { states: readonly string[] }) {
  const textRef = useRef<HTMLSpanElement>(null);
  const longest = states.reduce((best, state) => (state.length > best.length ? state : best), states[0] ?? "");

  useEffect(() => {
    const el = textRef.current;
    if (!el || states.length < 2) return;
    const styles = getComputedStyle(document.documentElement);
    const hold = Number.parseFloat(styles.getPropertyValue("--think-hold")) || 2000;
    const gap = Number.parseFloat(styles.getPropertyValue("--think-gap")) || 50;
    let index = 0;
    let outer = 0;
    let inner = 0;

    const tick = () => {
      outer = window.setTimeout(() => {
        index = (index + 1) % states.length;
        const next = states[index] ?? "";
        el.classList.add("is-exit");
        inner = window.setTimeout(() => {
          el.classList.add("is-enter-start");
          el.textContent = next;
          el.dataset.text = next;
          void el.offsetWidth;
          el.classList.remove("is-exit", "is-enter-start");
          tick();
        }, gap);
      }, hold);
    };
    tick();
    return () => {
      window.clearTimeout(outer);
      window.clearTimeout(inner);
    };
  }, [states]);

  return (
    <span className="t-think text-left" role="status">
      <span className="t-think-sizer" aria-hidden="true">
        {longest}
      </span>
      <span ref={textRef} className="t-think-text" data-text={states[0]}>
        {states[0]}
      </span>
    </span>
  );
}
