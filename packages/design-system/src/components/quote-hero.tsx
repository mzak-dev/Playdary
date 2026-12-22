import { animate, stagger } from "animejs";
import { Shuffle } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { useAutoplay, useOnScreen } from "../lib/autoplay";
import { prefersReducedMotion } from "../lib/motion-preference";
import { Button } from "./button";
import { PageHero } from "./page-hero";

export type Quote = { text: string; game: string; year: number };

type QuoteHeroProps = { user: string; quotes: Quote[]; interval?: number; compact?: boolean; onOpenGame?: (quote: Quote) => void; children?: ReactNode };

export function QuoteHero({ user, quotes, interval = 9000, compact = false, onOpenGame, children }: QuoteHeroProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [playing] = useAutoplay();
  const quoteRef = useRef<HTMLHeadingElement>(null);
  const quote = quotes[index % quotes.length];
  const reduced = prefersReducedMotion();
  const onScreen = useOnScreen(quoteRef);
  const showNext = () => setIndex((n) => (n + 1) % quotes.length);
  const showRandom = () => setIndex((n) => (n + 1 + Math.floor(Math.random() * (quotes.length - 1))) % quotes.length);

  useEffect(() => {
    if (paused || !playing || !onScreen || reduced || quotes.length < 2) return;
    const id = setInterval(showNext, interval);
    return () => clearInterval(id);
  }, [paused, playing, onScreen, reduced, quotes.length, interval, index]);

  useEffect(() => {
    if (reduced || !quoteRef.current) return;
    const animation = animate(quoteRef.current.querySelectorAll("[data-word]"), {
      opacity: [0, 1],
      translateY: [16, 0],
      filter: ["blur(8px)", "blur(0px)"],
      delay: stagger(70),
      duration: 650,
      ease: "outCubic",
    });
    return () => {
      animation.cancel();
    };
  }, [index, reduced]);

  if (!quote) return null;

  const shuffleButton = quotes.length > 1 && (
    <Button variant="ghost" size="sm" aria-label="Losuj cytat" title="Losuj cytat" onClick={showRandom} className="ml-1 size-8 px-0 align-middle text-muted-foreground pointer-coarse:size-11">
      <Shuffle size={16} aria-hidden />
    </Button>
  );

  return (
    <PageHero
      aria-label="Cytat z gry"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setPaused(false)}
      className={compact ? "pb-[96px]" : "pb-[120px]"}
    >
      <>
        <span className="text-sm leading-5 font-medium text-muted-foreground">
          Witaj,{" "}
          <strong className="animate-[shine_3.2s_linear_2] bg-[linear-gradient(110deg,var(--foreground)_35%,var(--primary)_50%,var(--foreground)_65%)] bg-[length:250%_100%] bg-clip-text font-bold text-transparent">
            {user}
          </strong>
        </span>
        <h1 ref={quoteRef} className={compact ? "max-w-[60ch] max-sm:min-h-[5.4em] font-display text-[clamp(17px,4.6vw,19px)] leading-[1.35] font-semibold tracking-tight" : "max-w-[45ch] font-display text-[clamp(36px,9vw,56px)] leading-[1.04] font-extrabold tracking-tight"}>
          <span className="sr-only">{quote.text}</span>
          {compact && <span aria-hidden>„</span>}
          {quote.text.split(" ").map((word, i) => (
            <Fragment key={`${index}-${i}`}>
              {i > 0 && " "}
              <span data-word aria-hidden className={reduced ? "inline-block" : "inline-block opacity-0"}>
                {word}
              </span>
            </Fragment>
          ))}
          {compact && <span aria-hidden>”</span>}
          {compact && (
            <button type="button" aria-label={`Znajdź grę: ${quote.game}`} onClick={() => onOpenGame?.(quote)} className="relative ml-2 inline-block py-2 -my-2 text-left font-sans text-[13px] leading-[18px] font-medium text-muted-foreground hover:text-primary focus-visible:text-primary">
              {quote.game} · {quote.year} →
            </button>
          )}
          {compact && shuffleButton}
        </h1>
        {!compact && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
              <span className="inline-flex items-center gap-2.5 text-sm leading-5 font-semibold text-muted-foreground before:h-[3px] before:w-7 before:rounded-sm before:bg-foreground">
                {quote.game} · {quote.year}
              </span>
              <Button variant="secondary" onClick={() => onOpenGame?.(quote)}>
                Zobacz grę
              </Button>
            {shuffleButton}
          </div>
        )}
        {children && <div className={compact ? "flex min-w-0 flex-col gap-4" : "mt-4 -mx-4 sm:-mx-8"}>{children}</div>}
      </>
    </PageHero>
  );
}
