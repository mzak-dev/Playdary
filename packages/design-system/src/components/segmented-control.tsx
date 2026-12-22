import { useEffect, useRef, useState } from "react";
import { cn } from "../lib/cn";

type SegmentedControlProps<T extends string> = {
  items: readonly T[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  wrap?: boolean;
  className?: string;
};

const FADE = 28;

export function SegmentedControl<T extends string>({ items, value, onChange, label, wrap = false, className }: SegmentedControlProps<T>) {
  const group = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState({ start: false, end: false });

  const updateFade = () => {
    const element = group.current;
    if (!element) return;
    const start = element.scrollLeft > 2;
    const end = element.scrollLeft + element.clientWidth < element.scrollWidth - 2;
    setFade((current) => (current.start === start && current.end === end ? current : { start, end }));
  };

  useEffect(() => {
    const element = group.current;
    const pressed = element?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!element || !pressed) return;
    const box = element.getBoundingClientRect();
    const button = pressed.getBoundingClientRect();
    if (button.left < box.left + FADE) element.scrollLeft -= box.left + FADE - button.left;
    if (button.right > box.right - FADE) element.scrollLeft += button.right - box.right + FADE;
    updateFade();
  }, [value]);

  useEffect(() => {
    if (!group.current) return;
    const observer = new ResizeObserver(updateFade);
    observer.observe(group.current);
    return () => observer.disconnect();
  }, []);

  const mask = fade.start || fade.end ? `linear-gradient(90deg, ${fade.start ? "transparent" : "#000"}, #000 ${FADE}px, #000 calc(100% - ${FADE}px), ${fade.end ? "transparent" : "#000"})` : undefined;

  return (
    <div
      ref={group}
      role="group"
      aria-label={label}
      onScroll={updateFade}
      style={{ maskImage: mask }}
      className={cn(
        "inline-flex max-w-full gap-1 rounded-[26px] bg-secondary p-1",
        wrap ? "flex-wrap" : "overflow-x-auto [scrollbar-width:none] sm:flex-wrap sm:overflow-visible",
        className,
      )}
    >
      {items.map((item) => (
        <button
          key={item}
          type="button"
          aria-pressed={item === value}
          onClick={() => onChange(item)}
          className={cn(
            "h-9 shrink-0 rounded-full px-3 text-sm font-semibold transition focus-visible:-outline-offset-2 active:scale-[0.97] sm:px-4 pointer-coarse:h-11",
            item === value ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
