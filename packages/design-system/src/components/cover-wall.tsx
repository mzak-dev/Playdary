import { useMemo, type MouseEvent } from "react";
import { cn } from "../lib/cn";
import { igdbImage } from "../lib/igdb-image";
import type { Game } from "../types";
import { GameCover } from "./game-cover";
import GridMotion from "./grid-motion";

type CoverWallProps = { games: Game[]; paused?: boolean; onPick?: (game: Game) => void; className?: string };

export function CoverWall({ games, paused = false, onPick, className }: CoverWallProps) {
  const tiles = useMemo(
    () =>
      games.map((game) => (
        <span data-game={game.id} className="block size-full cursor-pointer transition-transform duration-300 hover:scale-105 active:scale-100">
          {game.cover ? (
            <img src={igdbImage(game.cover)} alt="" draggable={false} decoding="async" className="size-full object-cover select-none" />
          ) : (
            <GameCover title={game.title} cover={null} className="aspect-auto h-full text-left text-base" />
          )}
        </span>
      )),
    [games],
  );

  const pick = (event: MouseEvent<HTMLDivElement>) => {
    const id = (event.target as HTMLElement).closest<HTMLElement>("[data-game]")?.dataset.game;
    const game = games.find((candidate) => String(candidate.id) === id);
    if (game) onPick?.(game);
  };

  return (
    <div aria-hidden onClick={pick} className={cn("overflow-hidden", className)}>
      <GridMotion items={tiles} aspectRatio={0.75} gap={14} angle={-12} speed={paused ? 0 : 18} parallax={paused ? 0 : 0.5} dim={0.5} spotlight={0.7} fade={0} tileColor="var(--secondary)" />
    </div>
  );
}
