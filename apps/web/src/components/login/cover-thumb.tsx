import { GameCover, cn, type Game } from "@playdary/design-system";

export const CoverThumb = ({ game, className }: { game: Game; className?: string }) => (
  <span aria-hidden className={cn("block aspect-[3/4] shrink-0 overflow-hidden rounded-sm bg-secondary", className)}>
    <GameCover title={game.title} cover={game.cover} className={cn("aspect-auto h-full", !game.cover && "p-1 [&>span]:text-[9px]")} />
  </span>
);
