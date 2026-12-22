import { Button, GameCover } from "@playdary/design-system";
import { useNavigate } from "@tanstack/react-router";
import { relativeTime } from "../../lib/friends";
import { useSetList } from "../../lib/library";
import { playtime, useLiveGame, usePlayPrompts, usePlayedGames, useSteamAccount, useSteamAction, useSteamRecheck, type PlayPrompt } from "../../lib/steam";
import { LoadError } from "../load-error";

const SHOWN = 6;

export function RecentlyPlayed({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const account = useSteamAccount(userId);
  const linked = Boolean(account.data);
  const played = usePlayedGames(userId, linked);
  const live = useLiveGame(userId, linked);
  const prompts = usePlayPrompts(userId, linked);
  useSteamRecheck(userId, linked);
  const setList = useSetList(userId);
  const action = useSteamAction(userId);

  if (!linked) return null;

  const open = (gameId: number) => navigate({ to: "/games/$gameId", params: { gameId: String(gameId) } });
  const answer = (gameId: number, list: "playing" | "done" | "dropped") => setList.mutate({ gameId, list }, { onSuccess: () => action.mutate({ kind: "dismiss", gameId }) });

  const promptActions = (prompt: PlayPrompt) =>
    prompt.kind === "finished"
      ? ([["Ukończona", "done"], ["Porzucona", "dropped"]] as const)
      : ([["Dodaj do „Gram”", "playing"]] as const);

  return (
    <section className="flex flex-col gap-4 rounded-lg bg-secondary p-6 md:col-span-6">
      <h3 className="text-xs leading-4 font-bold tracking-wider text-primary uppercase">Ostatnio grane na Steam</h3>
      {live.data && (
        <p className="flex items-center gap-2 text-[15px] leading-[22px] font-semibold">
          <i aria-hidden className="size-2.5 shrink-0 rounded-full bg-success" />
          <span className="min-w-0 wrap-anywhere">
            Teraz grasz w {live.data.title} <span className="font-normal text-muted-foreground">(początek: {relativeTime(live.data.since)})</span>
          </span>
        </p>
      )}
      {prompts.data?.map((prompt) => (
        <div key={prompt.gameId} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-accent p-4 text-accent-foreground">
          <p className="min-w-0 text-sm leading-[21px]">
            <b className="wrap-anywhere">{prompt.title}</b>
            {prompt.kind === "finished" ? ": od miesiąca bez gry. Ukończona czy porzucona?" : ": znowu w to grasz. Wracasz do tej gry?"}
          </p>
          <div className="flex flex-wrap gap-2">
            {promptActions(prompt).map(([label, list]) => (
              <Button key={list} variant="outline" size="sm" disabled={setList.isPending} onClick={() => answer(prompt.gameId, list)}>
                {label}
              </Button>
            ))}
            <Button variant="ghost" size="sm" disabled={action.isPending} onClick={() => action.mutate({ kind: "dismiss", gameId: prompt.gameId })}>
              {prompt.kind === "finished" ? "Wciąż gram" : "Nie"}
            </Button>
          </div>
        </div>
      ))}
      {played.isError && <LoadError text="Nie udało się wczytać ostatnio granych gier." onRetry={() => played.refetch()} />}
      {played.data?.length === 0 && (
        <p className="text-muted-foreground">{account.data?.gamesVisible === false ? "Steam nie pokazuje nam Twoich gier. Zobacz Ustawienia, sekcja Połączone konta." : "Brak gier z ostatnich 2 tygodni."}</p>
      )}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {played.data?.slice(0, SHOWN).map((game) => {
          const body = (
            <>
              <GameCover thumb decorative title={game.title} cover={game.cover} />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="line-clamp-2 text-[15px] leading-[20px] font-semibold wrap-anywhere">{game.title}</span>
                <span className="text-[13px] leading-[18px] text-muted-foreground">{playtime(game.minutesRecent)} w 2 tygodnie</span>
              </span>
            </>
          );
          return (
            <li key={game.key} className="min-w-0">
              {game.gameId === null ? (
                <div className="flex items-center gap-3 p-2">{body}</div>
              ) : (
                <button type="button" onClick={() => open(game.gameId!)} className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-accent">
                  {body}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
