import { MatchRing, Rating, type Game } from "@playdary/design-system";
import { CoverThumb } from "./cover-thumb";
import { FRIEND_SCORES, tasteMatch, type Scores } from "./scores";

type FriendsDemoProps = { games: Game[]; scores: Scores; onScore: (gameId: number, score: number) => void };

export function FriendsDemo({ games, scores, onScore }: FriendsDemoProps) {
  const rated = games.slice(0, FRIEND_SCORES.length);
  const match = tasteMatch(rated.map((game) => game.id), scores);

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
      <ul className="flex min-w-0 flex-1 flex-col gap-3">
        {rated.map((game, i) => (
          <li key={game.id} aria-label={game.title} className="flex items-center gap-2 sm:gap-3">
            <CoverThumb game={game} className="w-9 max-[359px]:hidden sm:w-12" />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-display text-sm leading-5 font-bold">{game.title}</span>
              <Rating value={scores[game.id] ?? 0} onChange={(score) => onScore(game.id, score)} />
              <span className="text-xs leading-4 text-muted-foreground">Kasia: {scores[game.id] ? `${FRIEND_SCORES[i]}/10` : "oceń, żeby odkryć"}</span>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-4 sm:w-36 sm:flex-col sm:text-center">
        <MatchRing value={match} />
        <p aria-live="polite" className="text-[13px] leading-[18px] text-muted-foreground">
          {match === null ? "Oceń choć jedną grę, żeby porównać się z Kasią." : match >= 0.8 ? "Możecie polecać sobie gry w ciemno." : "Macie o czym dyskutować."}
        </p>
      </div>
    </div>
  );
}
