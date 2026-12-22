import { useRef, useState, type KeyboardEvent } from "react";
import { cn } from "../lib/cn";

type RatingProps = { value: number; onChange?: (value: number) => void; disabled?: boolean; readOnly?: boolean };

const STEPS: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };

export function Rating({ value, onChange, disabled, readOnly }: RatingProps) {
  const group = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState(0);
  const [focusable, setFocusable] = useState(0);
  const shown = preview || value;

  const moveFocus = (event: KeyboardEvent, from: number) => {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    group.current?.querySelectorAll("button")[Math.min(10, Math.max(1, from + step)) - 1]?.focus();
  };

  const pick = (n: number) => {
    if (readOnly) return;
    setPreview(0);
    onChange?.(n === value ? 0 : n);
  };

  return (
    <div className="inline-flex max-w-full items-center gap-3">
      <div ref={group} role="radiogroup" aria-label="Twoja ocena" className="inline-flex min-w-0" onMouseLeave={() => setPreview(0)}>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={n === value}
            aria-label={`Oceń ${n} z 10`}
            disabled={disabled}
            tabIndex={!readOnly && n === (focusable || value || 1) ? 0 : -1}
            onPointerEnter={(event) => !readOnly && event.pointerType === "mouse" && setPreview(n)}
            onFocus={(event) => {
              setFocusable(n);
              if (!readOnly && event.currentTarget.matches(":focus-visible")) setPreview(n);
            }}
            onBlur={() => {
              setPreview(0);
              setFocusable(0);
            }}
            onKeyDown={(event) => moveFocus(event, n)}
            onClick={() => pick(n)}
            className={cn(
              readOnly ? "pointer-events-none" : "cursor-pointer disabled:cursor-not-allowed",
              "relative h-7 w-6 before:absolute before:inset-x-[3px] before:top-1/2 before:h-2 before:-translate-y-1/2 before:rounded-sm before:transition-colors focus-visible:-outline-offset-2 pointer-coarse:h-11",
              n <= shown ? "before:bg-rating" : "before:bg-input",
            )}
          />
        ))}
      </div>
      <span className="min-w-12 shrink-0 font-display text-[15px] leading-[22px] font-bold tabular-nums">{shown ? `${shown}/10` : "Oceń"}</span>
    </div>
  );
}
