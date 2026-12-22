import { X } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { cn } from "../lib/cn";

const VISIBLE_MS = 7000;

type Tone = "error" | "success";

let message: { text: string; tone: Tone } | null = null;
const listeners = new Set<() => void>();

const setMessage = (next: typeof message) => {
  message = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const showToast = (text: string, tone: Tone = "error") => setMessage({ text, tone });

export function Toaster() {
  const current = useSyncExternalStore(subscribe, () => message);

  useEffect(() => {
    if (!current) return;
    const id = setTimeout(() => setMessage(null), VISIBLE_MS);
    return () => clearTimeout(id);
  }, [current]);

  return (
    <div role="alert" className="pointer-events-none fixed inset-x-4 bottom-[calc(88px+env(safe-area-inset-bottom))] z-[70] flex justify-center">
      {current && (
        <div className={cn("pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl bg-popover py-2 pr-2 pl-4 text-sm leading-5 font-semibold text-popover-foreground shadow-pop ring-1", current.tone === "error" ? "ring-destructive" : "ring-success")}>
          {current.text}
          <button type="button" aria-label="Zamknij komunikat" onClick={() => setMessage(null)} className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-accent pointer-coarse:size-11">
            <X aria-hidden className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}
