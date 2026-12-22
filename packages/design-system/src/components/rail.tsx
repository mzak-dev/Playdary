import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { scrollBehavior } from "../lib/motion-preference";

type RailProps = { title: string; subtitle?: string; children: ReactNode };

const EDGE_TOLERANCE = 4;

export function Rail({ title, subtitle, children }: RailProps) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const scroll = (direction: 1 | -1) => track.current?.scrollBy({ left: direction * 320, behavior: scrollBehavior() });

  const updateEdges = () => {
    const element = track.current;
    if (!element) return;
    const start = element.scrollLeft <= EDGE_TOLERANCE;
    const end = element.scrollLeft >= element.scrollWidth - element.clientWidth - EDGE_TOLERANCE;
    setEdges((current) => (current.start === start && current.end === end ? current : { start, end }));
  };

  useEffect(updateEdges);

  useEffect(() => {
    if (!track.current) return;
    const observer = new ResizeObserver(updateEdges);
    observer.observe(track.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-[28px] leading-[34px] font-bold tracking-tight">{title}</h2>
          {subtitle && <p className="text-[13px] leading-[18px] text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="flex gap-2">
          {([-1, 1] as const).map((direction) => (
            <button
              key={direction}
              type="button"
              aria-label={direction === 1 ? "Przewiń w prawo" : "Przewiń w lewo"}
              disabled={direction === 1 ? edges.end : edges.start}
              onClick={() => scroll(direction)}
              className="grid size-10 place-items-center rounded-full bg-secondary transition hover:scale-[1.06] hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 disabled:hover:bg-secondary pointer-coarse:size-11"
            >
              {direction === 1 ? <ChevronRight aria-hidden className="size-[18px]" /> : <ChevronLeft aria-hidden className="size-[18px]" />}
            </button>
          ))}
        </div>
      </div>
      <div ref={track} tabIndex={0} role="region" aria-label={title} onScroll={updateEdges} className="-mx-0.5 flex snap-x gap-4 overflow-x-auto px-0.5 pt-1.5 pb-3.5 [scrollbar-width:none] focus-visible:-outline-offset-2 [&>*]:snap-start">
        {children}
      </div>
    </section>
  );
}
