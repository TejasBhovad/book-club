import { createContext, useContext } from "react";

export type ToastInput = {
  message: string;
  action?: { label: string; onClick: () => void };
};

export const ToastContext = createContext<(toast: ToastInput) => void>(() => {});

export function useToast() {
  return useContext(ToastContext);
}
