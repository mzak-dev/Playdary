import type { Friend, Game, GameList } from "../types";
import { FriendNotice } from "./friend-notice";
import { GameCover } from "./game-cover";
import { ListButton } from "./list-button";
import { ScoreBadge } from "./score-badge";

type GameRowProps = {
  game: Game;
  friend?: Friend;
  list?: GameList | null;
  onListChange?: (list: GameList | null) => void;
  onOpen?: () => void;
};

const formatDate = (timestamp: number) => new Date(timestamp).toLocaleDateString("pl-PL", { day: "numeric", month: "short", year: "numeric" });

export function GameRow({ game, friend, list = null, onListChange, onOpen }: GameRowProps) {
  return (
    <div className="group relative flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg px-3 py-3 transition-colors hover:z-10 hover:bg-card focus-within:z-10 sm:flex-nowrap sm:px-4">
      <button type="button" aria-label={`Otwórz: ${game.title}`} onClick={onOpen} className="absolute inset-0 z-[6] cursor-pointer rounded-lg focus-visible:-outline-offset-2" />
      <GameCover thumb decorative title={game.title} cover={game.cover} />
      <div className="flex min-w-0 flex-1 basis-[calc(100%-104px)] flex-col items-start gap-1 sm:basis-auto">
        <span className="text-base leading-[22px] font-semibold">{game.title}</span>
        <span className="text-[13px] leading-[18px] text-muted-foreground">{[game.platforms.slice(0, 3).join(", "), game.genres.slice(0, 2).join(", ")].filter(Boolean).join(" · ")}</span>
        {friend && (
          <div className="max-w-full max-sm:hidden">
            <FriendNotice {...friend} />
          </div>
        )}
      </div>
      <div className="max-sm:order-last">
        <ScoreBadge value={game.score} />
      </div>
      <span className="hidden w-[100px] shrink-0 text-right text-[13px] leading-[18px] font-medium text-muted-foreground sm:block">{game.releaseDate && formatDate(game.releaseDate)}</span>
      <div className="relative z-[7] max-sm:ml-[104px] sm:flex sm:w-40 sm:shrink-0 sm:justify-end">
        <ListButton value={list} onChange={onListChange} />
      </div>
      {friend && (
        <div className="order-last basis-full sm:hidden">
          <FriendNotice {...friend} />
        </div>
      )}
    </div>
  );
}
