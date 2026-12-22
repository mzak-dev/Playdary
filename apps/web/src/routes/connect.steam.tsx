import { Button, GameCover, PageHero, Skeleton } from "@playdary/design-system";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "../components/app-shell";
import { LoadError } from "../components/load-error";
import { SteamVisibilityHelp } from "../components/steam-visibility-help";
import { requireSession } from "../lib/auth";
import { useUserLists } from "../lib/library";
import { LIST_THRESHOLD_MINUTES, playtime, useFinishSteamLink, usePlayedGames, useStartSteamLink, useSteamAccount, useSteamAction } from "../lib/steam";

export const Route = createFileRoute("/connect/steam")({
  beforeLoad: async ({ location }) => ({ session: await requireSession(location) }),
  component: ConnectSteam,
});

const steamAnswer = () => {
  const params = Object.fromEntries(new URLSearchParams(window.location.search));
  return params["openid.mode"] ? params : null;
};

function ConnectSteam() {
  const { session } = Route.useRouteContext();
  const userId = session.user.id;
  const navigate = useNavigate();
  const [answer] = useState(steamAnswer);
  const cancelled = answer?.["openid.mode"] === "cancel";
  const finish = useFinishSteamLink(userId, cancelled ? null : answer);
  const settled = answer === null || cancelled || !finish.isPending;
  const account = useSteamAccount(userId);
  const start = useStartSteamLink();
  const action = useSteamAction(userId);
  const loading = !settled || account.isPending;
  const steam = account.data;
  const failure = steam ? undefined : finish.error?.message;
  const toSettings = () => navigate({ to: "/profile", search: { section: "Ustawienia" } });

  return (
    <AppShell session={session} title="Połącz ze Steam" active="profile">
      <PageHero>
        <h1 className="font-display text-[clamp(30px,8vw,40px)] leading-[1.1] font-extrabold tracking-tight">{steam && !loading ? "Steam połączony" : "Połącz ze Steam"}</h1>
      </PageHero>
      <div className="flex max-w-[720px] flex-col gap-6 px-4 py-10 sm:px-8">
        {loading && (
          <>
            <p role="status" className="text-muted-foreground">Sprawdzamy Twoje konto Steam.</p>
            <Skeleton aria-hidden className="h-40 rounded-lg" />
          </>
        )}
        {!loading && account.isError && <LoadError text="Nie udało się wczytać połączenia." onRetry={() => account.refetch()} />}
        {!loading && account.isSuccess && !steam && (
          <>
            <p role={failure ? "alert" : undefined}>{failure ?? (cancelled ? "Logowanie w Steam zostało przerwane." : "Konto Steam nie jest jeszcze połączone.")}</p>
            <div className="flex flex-wrap gap-3">
              <Button disabled={start.isPending} onClick={() => start.mutate()}>
                Połącz ze Steam
              </Button>
              <Button variant="ghost" onClick={toSettings}>
                Wróć do ustawień
              </Button>
            </div>
          </>
        )}
        {!loading && steam && (steam.profileVisible === false || steam.gamesVisible === false) && <SteamVisibilityHelp busy={action.isPending} onRetry={() => action.mutate({ kind: "refresh" })} />}
        {!loading && steam && <GamePicker userId={userId} gamesVisible={steam.gamesVisible === true} onDone={toSettings} />}
      </div>
    </AppShell>
  );
}

function GamePicker({ userId, gamesVisible, onDone }: { userId: string; gamesVisible: boolean; onDone: () => void }) {
  const played = usePlayedGames(userId);
  const lists = useUserLists(userId);
  const action = useSteamAction(userId);
  const [skipped, setSkipped] = useState<ReadonlySet<number>>(new Set());

  if (!gamesVisible)
    return (
      <div>
        <Button variant="secondary" onClick={onDone}>
          Przejdź do ustawień
        </Button>
      </div>
    );
  if (played.isPending || lists.isPending) return <Skeleton aria-hidden className="h-40 rounded-lg" />;
  if (played.isError || lists.isError) return <LoadError text="Nie udało się wczytać Twoich gier." onRetry={() => Promise.all([played.refetch(), lists.refetch()])} />;

  const candidates = played.data.filter((game): game is typeof game & { gameId: number } => {
    const list = game.gameId === null ? undefined : lists.data[game.gameId];
    return game.gameId !== null && game.minutesRecent >= LIST_THRESHOLD_MINUTES && (list === undefined || list === "wishlist");
  });
  const chosen = candidates.filter((game) => !skipped.has(game.gameId)).map((game) => game.gameId);
  const toggle = (gameId: number) =>
    setSkipped((current) => {
      const next = new Set(current);
      if (!next.delete(gameId)) next.add(gameId);
      return next;
    });

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        action.mutate({ kind: "confirm", games: chosen }, { onSuccess: onDone });
      }}
    >
      {candidates.length === 0 ? (
        <p>Z ostatnich 2 tygodni nie ma nowych gier do dodania. Kolejne pojawią się na liście „Gram” po godzinie gry.</p>
      ) : (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-3">Wybierz gry, które mają trafić na listę „Gram”. Kolejne dodamy same po godzinie gry, co możesz wyłączyć w ustawieniach.</legend>
          {candidates.map((game) => (
            <label key={game.key} className="flex cursor-pointer items-center gap-4 rounded-lg bg-secondary p-3 has-focus-visible:outline-2 has-focus-visible:outline-ring">
              <input type="checkbox" checked={!skipped.has(game.gameId)} onChange={() => toggle(game.gameId)} className="size-5 shrink-0 accent-primary" />
              <GameCover thumb decorative title={game.title} cover={game.cover} />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-[15px] leading-[20px] font-semibold wrap-anywhere">{game.title}</span>
                <span className="text-[13px] leading-[18px] text-muted-foreground">{playtime(game.minutesRecent)} w 2 tygodnie</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
      <div>
        <Button type="submit" disabled={action.isPending}>
          {chosen.length > 0 ? `Dodaj do „Gram” (${chosen.length})` : "Gotowe"}
        </Button>
      </div>
    </form>
  );
}
