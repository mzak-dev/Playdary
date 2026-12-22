import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useAutoplay, useOnScreen } from "../lib/autoplay";
import { cn } from "../lib/cn";
import { igdbImage } from "../lib/igdb-image";
import { prefersReducedMotion } from "../lib/motion-preference";
import { waitingLabel } from "../lib/plural";
import { NO_RELEASE_DATE, daysUntilLabel } from "../lib/release-label";
import type { Friend, Game, GameList } from "../types";
import { Avatar } from "./avatar";
import { Button } from "./button";
import { Countdown } from "./countdown";
import { GameCover } from "./game-cover";
import { ListButton } from "./list-button";

type FeaturedHeroProps = {
  games: Game[];
  following: (id: number) => boolean;
  list: (id: number) => GameList | null;
  friend?: (id: number) => Friend | undefined;
  onFollow: (id: number, follow: boolean) => void;
  onListChange: (id: number, list: GameList | null) => void;
  onOpen: (id: number) => void;
  interval?: number;
};

const SWIPE_DISTANCE = 50;
const ROUND_BUTTON = "grid size-10 place-items-center rounded-full border border-white/20 bg-white/10 backdrop-blur-sm transition hover:bg-white/20 pointer-coarse:size-11";

const premiereDate = (releaseDate: number | null) =>
  releaseDate ? new Date(releaseDate).toLocaleDateString("pl-PL", { weekday: "short", day: "numeric", month: "long", year: "numeric" }) : NO_RELEASE_DATE;

const friendsLabel = ({ kind, users }: Friend) =>
  `${users.length === 1 ? "1 Twój znajomy" : `${users.length} Twoich znajomych`} ${kind === "rated" ? "z oceną" : "obserwuje"}`;

export function FeaturedHero({ games, following, list, friend, onFollow, onListChange, onOpen, interval = 7000 }: FeaturedHeroProps) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [playing, setPlaying] = useAutoplay();
  const root = useRef<HTMLDivElement>(null);
  const topList = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const onScreen = useOnScreen(root);
  const count = games.length;
  const game = games[index % Math.max(count, 1)];
  const paused = !playing || hovered || focused || menuOpen || !onScreen;
  const step = (direction: 1 | -1) => setIndex((n) => (n + direction + count) % count);

  useEffect(() => {
    if (paused || count < 2 || prefersReducedMotion()) return;
    const id = setTimeout(() => step(1), interval);
    return () => clearTimeout(id);
  }, [paused, count, interval, index]);

  useEffect(() => {
    const container = topList.current;
    const active = container?.children[index];
    if (!container || !active) return;
    const box = container.getBoundingClientRect();
    const item = active.getBoundingClientRect();
    if (item.top < box.top) container.scrollTop -= box.top - item.top;
    if (item.bottom > box.bottom) container.scrollTop += item.bottom - box.bottom;
    if (item.left < box.left) container.scrollLeft -= box.left - item.left;
    if (item.right > box.right) container.scrollLeft += item.right - box.right;
  }, [index]);

  const startSwipe = (event: PointerEvent<HTMLElement>) => {
    touchStart.current = event.pointerType === "touch" && event.currentTarget.contains(event.target as Node) ? { x: event.clientX, y: event.clientY } : null;
  };

  const endSwipe = (event: PointerEvent<HTMLElement>) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || count < 2) return;
    const dx = event.clientX - start.x;
    if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(event.clientY - start.y)) step(dx < 0 ? 1 : -1);
  };

  if (!game) return null;
  const isFollowing = following(game.id);
  const fans = friend?.(game.id);
  const genres = game.genres.slice(0, 3).join(" · ");

  return (
    <div
      ref={root}
      onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setFocused(false)}
      className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_280px]"
    >
      <article
        aria-roledescription="karuzela"
        aria-label="Najbardziej wyczekiwana gra"
        onPointerDown={startSwipe}
        onPointerUp={endSwipe}
        className="dark relative isolate min-w-0 touch-pan-y overflow-hidden rounded-3xl border border-[var(--nav-border)] bg-[#0b0b0f] text-foreground shadow-[0_30px_70px_rgba(0,0,0,0.45)]"
      >
        {game.cover && (
          <img aria-hidden alt="" src={igdbImage(game.cover, "t_cover_big")} className="absolute inset-0 -z-10 size-full scale-125 object-cover opacity-50 blur-3xl saturate-150" />
        )}
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(8,8,12,0.94)_0%,rgba(8,8,12,0.82)_34%,rgba(8,8,12,0.35)_62%,rgba(8,8,12,0.05)_100%),linear-gradient(to_top,rgba(8,8,12,0.75),transparent_40%)]" />
        <span aria-hidden className="pointer-events-none absolute top-1.5 right-7 -z-10 hidden font-display text-[clamp(100px,12vw,170px)] leading-none font-extrabold tracking-[-0.04em] text-transparent select-none [-webkit-text-stroke:2px_rgba(255,255,255,0.16)] sm:block">
          {String(index + 1).padStart(2, "0")}
        </span>
        <div
          key={game.id}
          className="grid min-h-[576px] max-[359px]:min-h-[640px] animate-in content-start gap-x-4 gap-y-3 p-4 pb-20 duration-500 fade-in slide-in-from-bottom-4 grid-cols-[96px_minmax(0,1fr)] sm:min-h-[500px] sm:grid-cols-[176px_minmax(0,1fr)] sm:content-center sm:gap-x-9 sm:gap-y-2 sm:px-9 sm:pt-7 sm:pb-16 xl:grid-cols-[224px_minmax(0,1fr)]"
        >
          <div className="self-start overflow-hidden rounded-md shadow-pop ring-1 ring-white/10 sm:row-span-2 sm:self-center sm:rounded-lg [&_div]:aspect-[3/4] [&_img]:aspect-[3/4]">
            <GameCover title={game.title} cover={game.cover} sizes="(min-width: 1280px) 224px, (min-width: 640px) 176px, 96px" />
          </div>
          <div className="flex min-w-0 flex-col items-start gap-2 sm:self-end">
            <p className="text-xs leading-5 font-bold tracking-widest text-white/70 uppercase">
              <span className="mr-1.5 rounded-full bg-rating px-2 py-0.5 tracking-normal text-highlight-foreground">#{index + 1}</span>
              najbardziej wyczekiwana gra
            </p>
            <h2 title={game.title} className="line-clamp-3 max-w-full font-display text-[clamp(20px,6vw,40px)] leading-[1.08] font-extrabold tracking-tight wrap-anywhere sm:line-clamp-2 lg:text-[32px] xl:text-[42px]">
              {game.title}
            </h2>
            <p className="line-clamp-2 max-w-full text-[13px] leading-[18px] text-white/70 sm:line-clamp-1 sm:text-sm sm:leading-5">
              {game.developer}
              {game.developer && genres && <i className="mx-2 not-italic opacity-50">·</i>}
              {genres}
            </p>
          </div>
          <div className="flex min-w-0 flex-col items-start gap-2.5 max-sm:col-span-2 sm:gap-2 sm:self-start">
            {game.summary && <p className="line-clamp-2 max-w-[60ch] text-[13px] leading-5 text-white/80 lg:hidden xl:line-clamp-2 xl:text-[15px] xl:leading-[23px]">{game.summary}</p>}
            <Countdown to={game.releaseDate} />
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-sm leading-5 text-white/70">
              <span>
                <b className="font-bold text-white">Premiera:</b> {premiereDate(game.releaseDate)}
              </span>
              <span className="flex flex-wrap gap-1.5">
                {game.platforms.slice(0, 4).map((platform) => (
                  <span key={platform} className="rounded-full border border-white/15 bg-white/10 px-2.5 py-[3px] text-[11px] leading-4 font-bold text-white">
                    {platform}
                  </span>
                ))}
              </span>
            </div>
            {(game.hypes > 0 || fans) && (
              <div className="flex min-h-7 items-center gap-3 text-xs leading-4 font-semibold text-white/80 sm:text-[13px] sm:leading-[18px]">
                {fans && (
                  <span aria-hidden className="flex pl-2">
                    {fans.users.slice(0, 3).map((user) => (
                      <Avatar key={user.name} name={user.name} size="sm" className="-ml-2 size-7 ring-2 ring-[#121216]" />
                    ))}
                  </span>
                )}
                <span>{[game.hypes > 0 && `${waitingLabel(game.hypes)} (IGDB)`, fans && friendsLabel(fans)].filter(Boolean).join(" · ")}</span>
              </div>
            )}
            <div className="mt-1 flex flex-wrap gap-2">
              <Button size="md" variant={isFollowing ? "outline" : "primary"} aria-pressed={isFollowing} onClick={() => onFollow(game.id, !isFollowing)} className="lg:max-xl:px-4">
                {isFollowing ? "Obserwujesz" : "Obserwuj"}
              </Button>
              <ListButton size="md" value={list(game.id)} onOpenChange={setMenuOpen} onChange={(value) => onListChange(game.id, value)} />
              <Button size="md" variant="ghost" onClick={() => onOpen(game.id)} className="lg:max-xl:px-3">
                Szczegóły
              </Button>
            </div>
          </div>
        </div>
        {count > 1 && (
          <>
            <span aria-hidden className="absolute bottom-7 left-4 h-[3px] w-[30%] max-w-64 overflow-hidden rounded-sm bg-white/20 motion-reduce:hidden sm:left-9">
              <i key={`${game.id}-${paused}`} className={cn("block h-full origin-left bg-white", paused ? "scale-x-0" : "animate-[hero-progress_linear_both]")} style={{ animationDuration: `${interval}ms` }} />
            </span>
            <div className="absolute right-3 bottom-3 flex items-center gap-2 sm:right-5 sm:bottom-4">
              <button type="button" aria-label={playing ? "Zatrzymaj automatyczne przewijanie" : "Wznów automatyczne przewijanie"} onClick={() => setPlaying(!playing)} className={cn(ROUND_BUTTON, "motion-reduce:hidden")}>
                {playing ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
              </button>
              <button type="button" aria-label="Poprzednia gra" onClick={() => step(-1)} className={ROUND_BUTTON}>
                <ChevronLeft aria-hidden className="size-5" />
              </button>
              <span className="text-[13px] font-bold tabular-nums">
                {index + 1} / {count}
              </span>
              <button type="button" aria-label="Następna gra" onClick={() => step(1)} className={ROUND_BUTTON}>
                <ChevronRight aria-hidden className="size-5" />
              </button>
            </div>
          </>
        )}
      </article>

      <div role="group" aria-label="Top 10 najbardziej wyczekiwanych" className="flex min-w-0 flex-col gap-2 rounded-3xl border border-[var(--nav-border)] bg-[var(--nav-bg)] p-2.5 backdrop-blur-[18px]">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3 px-2 pt-1 font-display text-sm font-bold">
          Najbardziej wyczekiwane <span className="text-xs font-medium text-muted-foreground">wg oczekujących w IGDB</span>
        </p>
        <div className="min-w-0 lg:relative lg:min-h-0 lg:flex-1">
          <div ref={topList} className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] lg:absolute lg:inset-0 lg:flex-col lg:gap-0.5 lg:overflow-x-hidden lg:overflow-y-auto lg:[scrollbar-width:thin]">
            {games.map((item, i) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
                className={cn(
                  "flex w-44 shrink-0 items-center gap-2.5 rounded-xl border p-1.5 pr-2.5 text-left transition-colors hover:bg-foreground/5 focus-visible:-outline-offset-2 sm:w-52 lg:w-full",
                  i === index ? "border-primary/70 bg-foreground/10" : "border-transparent",
                )}
              >
                <span className="w-5 shrink-0 text-center font-display text-sm font-extrabold text-muted-foreground">{i + 1}</span>
                <span className="h-[50px] w-[38px] shrink-0 overflow-hidden rounded-md bg-secondary">
                  {item.cover && <img alt="" loading="lazy" src={igdbImage(item.cover, "t_cover_small")} className="size-full object-cover" />}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate font-display text-[13px] leading-[17px] font-bold">{item.title}</span>
                  <span className="text-[11px] leading-[14px] font-semibold text-primary">{daysUntilLabel(item.releaseDate)}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
