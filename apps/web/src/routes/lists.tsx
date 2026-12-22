import { Button, GameRow, PageHero, SegmentedControl, Skeleton, type GameList } from "@playdary/design-system";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { AppShell } from "../components/app-shell";
import { GameEmptyState } from "../components/game-empty-state";
import { LoadError } from "../components/load-error";
import { requireSession } from "../lib/auth";
import { useFriends } from "../lib/games";
import { useListedGames, useSetList, useUserLists } from "../lib/library";

const FILTERS: { label: string; id: GameList | "all" }[] = [
  { label: "Wszystkie", id: "all" },
  { label: "Gram", id: "playing" },
  { label: "Chcę zagrać", id: "wishlist" },
  { label: "Ukończone", id: "done" },
  { label: "Porzucone", id: "dropped" },
];

export const Route = createFileRoute("/lists")({
  validateSearch: (search: Record<string, unknown>): { list?: GameList } => {
    const id = FILTERS.find((item) => item.id === search.list)?.id;
    return { list: id === "all" ? undefined : id };
  },
  beforeLoad: async ({ location }) => ({ session: await requireSession(location) }),
  component: Lists,
});

const EMPTY_TEXT: Record<GameList | "all", { title: string; text: string }> = {
  all: { title: "Nie masz jeszcze żadnych list", text: "Dodaj grę do listy na jej stronie albo na karcie, a pojawi się tutaj." },
  playing: { title: "Nic teraz nie grasz", text: "Gry oznaczone jako „Gram” trafią na tę listę." },
  wishlist: { title: "Lista życzeń jest pusta", text: "Oznacz gry, w które chcesz zagrać, żeby o nich nie zapomnieć." },
  done: { title: "Brak ukończonych gier", text: "Gry oznaczone jako „Ukończone” trafią na tę listę." },
  dropped: { title: "Brak porzuconych gier", text: "Tu znajdziesz gry odłożone na bok." },
};

function Lists() {
  const { session } = Route.useRouteContext();
  const navigate = useNavigate({ from: Route.fullPath });
  const { list: active = "all" } = Route.useSearch();
  const userId = session.user.id;
  const listed = useListedGames(userId);
  const lists = useUserLists(userId);
  const setList = useSetList(userId);

  const rows = useMemo(
    () => (listed.data ?? []).filter((game) => lists.data?.[game.id]).sort((a, b) => a.title.localeCompare(b.title, "pl")),
    [listed.data, lists.data],
  );
  const counts = useMemo(() => {
    const result: Record<string, number> = { all: rows.length };
    for (const game of rows) {
      const list = lists.data?.[game.id];
      if (list) result[list] = (result[list] ?? 0) + 1;
    }
    return result;
  }, [rows, lists.data]);
  const visible = active === "all" ? rows : rows.filter((game) => lists.data?.[game.id] === active);
  const friends = useFriends(useMemo(() => visible.map((game) => game.id).sort((a, b) => a - b), [visible])).data;
  const failed = listed.isError || lists.isError;
  const pending = !failed && (listed.isPending || lists.isPending);
  const labels = FILTERS.map((item) => `${item.label} · ${pending || failed ? "–" : (counts[item.id] ?? 0)}`);
  const activeIndex = FILTERS.findIndex((item) => item.id === active);
  const pickFilter = (label: string) => {
    const id = FILTERS[labels.indexOf(label)]?.id;
    void navigate({ search: { list: id === "all" ? undefined : id }, replace: true, resetScroll: false });
  };
  const empty = EMPTY_TEXT[active];

  return (
    <AppShell session={session} title="Moje listy" active="lists">
      <PageHero className="pb-[104px]">
        <h1 className="font-display text-[clamp(32px,8vw,48px)] leading-[1.05] font-extrabold tracking-tight">Moje listy</h1>
        <div>
          <SegmentedControl label="Filtr list" items={labels} value={labels[activeIndex]!} onChange={pickFilter} />
        </div>
      </PageHero>

      <div className="relative z-[3] -mt-[72px] min-h-[55vh] rounded-t-xl border border-b-0 border-white/5 bg-card/90 px-4 sm:bg-card/70 pt-10 pb-18 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_-24px_60px_rgba(0,0,0,0.35)] sm:backdrop-blur-xl sm:px-8">
        {failed && <LoadError text="Nie udało się wczytać list." onRetry={() => { void listed.refetch(); void lists.refetch(); }} />}

        {pending && (
          <div aria-hidden className="flex flex-col gap-1">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4 px-4 py-3">
                <Skeleton className="h-[60px] w-[88px] shrink-0" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3.5 w-1/4" />
                </div>
                <Skeleton className="h-10 w-10 rounded-full" />
              </div>
            ))}
          </div>
        )}

        {!pending && !failed && visible.length === 0 && (
          <GameEmptyState
            key={active}
            label={FILTERS[activeIndex]!.label}
            title={empty.title}
            text={empty.text}
            action={<Button onClick={() => navigate({ to: "/" })}>Przeglądaj popularne</Button>}
          />
        )}

        <div className="flex flex-col gap-1">
          {visible.map((game) => (
            <GameRow
              key={game.id}
              game={game}
              friend={friends?.[game.id]}
              list={lists.data?.[game.id] ?? null}
              onListChange={(list) => setList.mutate({ gameId: game.id, list })}
              onOpen={() => navigate({ to: "/games/$gameId", params: { gameId: String(game.id) } })}
            />
          ))}
        </div>
      </div>
    </AppShell>
  );
}
