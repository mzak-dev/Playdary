import { Button, Countdown, GameCover, cn, type Game } from "@playdary/design-system";
import { Check, Eye } from "lucide-react";
import { useState } from "react";
import { CoverThumb } from "./cover-thumb";

const STRIP = 6;

type ReleasesDemoProps = { games: Game[]; selected: Game | undefined; onSelect: (game: Game) => void };

export function ReleasesDemo({ games, selected, onSelect }: ReleasesDemoProps) {
  const [followed, setFollowed] = useState<ReadonlySet<number>>(new Set());
  const game = selected ?? games[0];
  if (!game) return null;

  const following = followed.has(game.id);
  const nearest = games.slice(0, STRIP);
  const strip = nearest.includes(game) ? nearest : [game, ...nearest.slice(0, STRIP - 1)];
  const toggle = () => setFollowed((ids) => new Set(following ? [...ids].filter((id) => id !== game.id) : [...ids, game.id]));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex gap-4 sm:gap-6">
        <GameCover key={game.id} title={game.title} cover={game.cover} className="aspect-[3/4] w-24 shrink-0 self-start rounded-md animate-in fade-in duration-300 sm:w-36" />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
          <div className="flex flex-col gap-1">
            <p className="line-clamp-2 font-display text-lg leading-6 font-bold sm:text-[22px] sm:leading-7">{game.title}</p>
            <p className="text-[13px] leading-[18px] text-muted-foreground">
              {new Date(game.releaseDate!).toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>
          <div className="max-sm:hidden"><Countdown to={game.releaseDate} /></div>
          <div className="sm:hidden"><Countdown to={game.releaseDate} compact /></div>
          <Button size="sm" variant={following ? "outline" : "secondary"} aria-pressed={following} onClick={toggle}>
            {following ? <Check aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
            {following ? "Obserwujesz" : "Obserwuj"}
          </Button>
        </div>
      </div>
      <div role="group" aria-label="Nadchodzące premiery" className="grid max-w-md grid-cols-6 gap-2.5">
        {strip.map((candidate) => (
          <button
            key={candidate.id}
            type="button"
            aria-pressed={candidate === game}
            aria-label={candidate.title}
            title={candidate.title}
            onClick={() => onSelect(candidate)}
            className={cn("rounded-sm transition", candidate === game ? "ring-2 ring-foreground ring-offset-2 ring-offset-card" : "opacity-60 hover:opacity-100 focus-visible:opacity-100")}
          >
            <CoverThumb game={candidate} className="w-full" />
          </button>
        ))}
      </div>
    </div>
  );
}
