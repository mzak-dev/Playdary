import { GameCover, ListButton, Rating, ScoreBadge, type Game, type GameList } from "@playdary/design-system";
import { useState } from "react";
import type { Scores } from "./scores";

type RatingsDemoProps = { game: Game | undefined; scores: Scores; onScore: (gameId: number, score: number) => void };

const verdict = (own: number, average: number) => {
  const gap = own * 10 - average;
  if (Math.abs(gap) <= 7) return "Oceniasz ją podobnie jak inni gracze.";
  return gap > 0 ? "Cenisz ją wyżej niż inni gracze." : "Oceniasz ją surowiej niż inni gracze.";
};

export function RatingsDemo({ game, scores, onScore }: RatingsDemoProps) {
  const [lists, setLists] = useState<Record<number, GameList | null>>({});
  if (!game) return null;
  const own = scores[game.id] ?? 0;

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 sm:grid-rows-[auto_1fr] sm:gap-x-6">
      <GameCover key={game.id} title={game.title} cover={game.cover} className="aspect-[3/4] w-20 self-start rounded-md animate-in fade-in duration-300 sm:row-span-2 sm:w-44" />
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="line-clamp-2 font-display text-lg leading-6 font-bold sm:text-[22px] sm:leading-7">{game.title}</p>
          <p className="text-[13px] leading-[18px] text-muted-foreground">{[...game.genres.slice(0, 2), new Date(game.releaseDate!).getFullYear()].join(" · ")}</p>
        </div>
        {game.score !== null && <ScoreBadge value={game.score} />}
      </div>
      <div className="col-span-2 flex flex-col items-start gap-4 sm:col-span-1">
        <Rating value={own} onChange={(score) => onScore(game.id, score)} />
        <p aria-live="polite" className="min-h-10 text-sm leading-5 text-muted-foreground">
          {own && game.score !== null ? verdict(own, game.score) : own ? "Ocena zapisana w tym przykładzie." : "Wybierz ocenę od 1 do 10."}
        </p>
        <ListButton value={lists[game.id] ?? null} onChange={(list) => setLists({ ...lists, [game.id]: list })} />
      </div>
    </div>
  );
}
