import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { useToast as useAstryxToast } from "@astryxdesign/core/Toast";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

export type ToastTone = "success" | "error" | "warning" | "info";

export interface ToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
  duration?: number;
}

interface ToastContextValue {
  toast: (input: ToastInput) => number;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let toastSequence = 0;

/** 用 Astryx Toast 接管通知队列，保留现有 toast({ title, tone }) 调用方式。 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const showToast = useAstryxToast();
  const dismissers = useRef(new Map<number, () => void>());

  const dismiss = useCallback((id: number) => {
    dismissers.current.get(id)?.();
    dismissers.current.delete(id);
  }, []);

  const toast = useCallback(
    (input: ToastInput) => {
      toastSequence += 1;
      const id = toastSequence;
      const duration = input.duration ?? 4500;
      const dismissCurrent = showToast({
        body: (
          <VStack gap={0.5}>
            <Text weight="semibold" color="inherit">
              {input.title}
            </Text>
            {input.description && (
              <Text type="supporting" color="inherit">
                {input.description}
              </Text>
            )}
          </VStack>
        ),
        type: input.tone === "error" ? "error" : "info",
        isAutoHide: duration > 0,
        autoHideDuration: Math.max(duration, 1000),
        onHide: () => dismissers.current.delete(id),
      });
      if (dismissCurrent) dismissers.current.set(id, dismissCurrent);
      return id;
    },
    [showToast],
  );

  const value = useMemo(() => ({ toast, dismiss }), [dismiss, toast]);

  return (
    <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast 必须在 ToastProvider 内使用");
  return context;
}
