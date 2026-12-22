import { useRef, useState, type FocusEvent } from "react";
import { useAutoplay } from "../lib/autoplay";
import { cn } from "../lib/cn";
import type { Game } from "../types";
import { Countdown } from "./countdown";

type ReleaseTickerProps = { games: Game[]; onOpen?: (id: number) => void };

export function ReleaseTicker({ games, onOpen }: ReleaseTickerProps) {
  const container = useRef<HTMLDivElement>(null);
  const [playing] = useAutoplay();
  const [focused, setFocused] = useState(false);
  const still = focused || !playing;

  const showFocused = (event: FocusEvent<HTMLElement>) => {
    const button = event.target;
    if (!button.matches(":focus-visible")) return;
    setFocused(true);
    requestAnimationFrame(() => button.scrollIntoView({ inline: "center", block: "nearest" }));
  };

  const leave = (event: FocusEvent<HTMLElement>) => {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    setFocused(false);
    if (playing) container.current?.scrollTo({ left: 0 });
  };

  return (
    <div
      ref={container}
      role="region"
      aria-label="Najbliższe premiery"
      onFocus={showFocused}
      onBlur={leave}
      className={cn(
        "group/ticker py-1.5 [scrollbar-width:none] motion-reduce:overflow-x-auto motion-reduce:[mask-image:none] pointer-coarse:overflow-x-auto pointer-coarse:[mask-image:none]",
        still ? "overflow-x-auto" : "overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]",
      )}
    >
      <div className={cn("flex w-max gap-1.5 pointer-coarse:animate-none pointer-coarse:px-4", !still && "animate-[marquee_70s_linear_infinite] group-hover/ticker:[animation-play-state:paused]")}>
        {[...games, ...games].map((game, i) => {
          const duplicate = i >= games.length;
          return (
            <button
              key={`${game.id}-${i}`}
              type="button"
              aria-hidden={duplicate}
              tabIndex={duplicate ? -1 : 0}
              onClick={() => onOpen?.(game.id)}
              className={cn(
                "inline-flex h-9 items-center gap-2.5 rounded-full px-3.5 text-[13px] font-medium whitespace-nowrap text-muted-foreground transition before:size-1.5 before:rounded-full before:bg-primary hover:bg-foreground/10 hover:text-foreground focus-visible:bg-foreground/10 focus-visible:-outline-offset-2 pointer-coarse:h-11",
                duplicate && "motion-reduce:hidden pointer-coarse:hidden",
                duplicate && still && "hidden",
              )}
            >
              <span className="font-bold text-foreground">{game.title}</span>
              <Countdown to={game.releaseDate} compact />
            </button>
          );
        })}
      </div>
    </div>
  );
}
