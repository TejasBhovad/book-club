import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

type ToastInput = {
  message: string;
  action?: { label: string; onClick: () => void };
};

const ToastContext = createContext<(toast: ToastInput) => void>(() => {});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastInput | null>(null);
  const [open, setOpen] = useState(false);
  const hideTimer = useRef(0);

  const clear = useCallback(() => setOpen(false), []);

  const show = useCallback((next: ToastInput) => {
    window.clearTimeout(hideTimer.current);
    setOpen(false);
    window.setTimeout(() => {
      setToast(next);
      setOpen(true);
    }, 30);
  }, []);

  useEffect(() => {
    if (!open) return;
    hideTimer.current = window.setTimeout(clear, 5000);
    return () => window.clearTimeout(hideTimer.current);
  }, [open, toast, clear]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 sm:bottom-6 sm:justify-end sm:px-6">
        <div
          className={`t-toast ${open ? "is-open" : ""}`}
          role="status"
          onMouseEnter={() => window.clearTimeout(hideTimer.current)}
          onMouseLeave={() => {
            if (open) hideTimer.current = window.setTimeout(clear, 5000);
          }}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0 text-[var(--accent-clay)]">
              <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
              <path d="M5.3 8.2 7.2 10l3.5-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="truncate">{toast?.message}</span>
          </span>
          {toast?.action ? (
            <button
              type="button"
              onClick={() => {
                toast.action?.onClick();
                clear();
              }}
            >
              {toast.action.label}
            </button>
          ) : null}
        </div>
      </div>
    </ToastContext.Provider>
  );
}
