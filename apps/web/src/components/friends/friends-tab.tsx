import { ActivityItem, Avatar, Button, MatchMeter, MatchRing, Skeleton, StatTile, Switch, TextField, scrollBehavior } from "@playdary/design-system";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { doneCount, playingLabel, relativeTime, useFriendAction, useFriendCards, useFriendDetail, type FriendCard } from "../../lib/friends";
import { ratingsCount } from "../../lib/taste";
import { LoadError } from "../load-error";
import { RowSkeletons } from "./row-skeletons";
import { Panel } from "../panel";

const sinceLabel = (since: number) => new Date(since).toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" });
const statusLabel = (card: FriendCard) => playingLabel(card) ?? `Znajomi od ${sinceLabel(card.since)}`;

type FriendsTabProps = { userId: string; friendId?: string; onSelect: (id?: string) => void };

export function FriendsTab({ userId, friendId, onSelect }: FriendsTabProps) {
  const cards = useFriendCards();
  const [query, setQuery] = useState("");
  const lastOpened = useRef<string | undefined>(undefined);
  const selected = cards.data?.find((card) => card.id === friendId);

  useEffect(() => {
    if (friendId) lastOpened.current = friendId;
    else if (lastOpened.current) document.getElementById(`friend-${lastOpened.current}`)?.focus();
  }, [friendId]);

  if (selected) return <FriendDetail key={selected.id} userId={userId} card={selected} onBack={() => onSelect()} />;

  const needle = query.trim().toLowerCase();
  const visible = (cards.data ?? []).filter((card) => card.username.toLowerCase().includes(needle));

  return (
    <div className="flex flex-col gap-6">
      <div className="max-w-md">
        <TextField label="Szukaj wśród znajomych" type="search" autoComplete="off" placeholder="Nazwa użytkownika" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {cards.isError && <LoadError text="Nie udało się wczytać znajomych." onRetry={() => cards.refetch()} />}
      {cards.isPending && (
        <div aria-hidden className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[156px] rounded-lg" />
          ))}
        </div>
      )}
      {cards.data && visible.length === 0 && (
        <p className="text-muted-foreground">{cards.data.length === 0 ? "Nie masz jeszcze znajomych. Dodaj kogoś w zakładce Dodaj." : "Brak znajomych pasujących do wyszukiwania."}</p>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((card) => (
          <button key={card.id} id={`friend-${card.id}`} type="button" onClick={() => onSelect(card.id)} className="flex min-w-0 flex-col gap-4 rounded-lg border border-transparent bg-secondary p-5 text-left transition duration-200 hover:-translate-y-[3px] hover:border-primary focus-visible:border-primary motion-reduce:transition-none">
            <span className="flex items-center gap-3.5">
              <Avatar name={card.username} status={card.playing?.liveSince ? "playing" : undefined} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-base leading-[22px] font-bold">{card.username}</span>
                <span className={`truncate text-[13px] leading-[18px] ${card.playing?.liveSince ? "font-medium text-success" : "text-muted-foreground"}`}>{statusLabel(card)}</span>
              </span>
            </span>
            <MatchMeter value={card.match} />
            <span className="text-[13px] leading-[18px] text-muted-foreground">
              {card.done === null ? "Lista ukryta" : `${doneCount(card.done)} · ${ratingsCount(card.rated ?? 0)}`}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

type DetailProps = { userId: string; card: FriendCard; onBack: () => void };

function FriendDetail({ userId, card, onBack }: DetailProps) {
  const navigate = useNavigate();
  const detail = useFriendDetail(card.id);
  const action = useFriendAction(userId);
  const [confirming, setConfirming] = useState(false);
  const openGame = (gameId: number) => navigate({ to: "/games/$gameId", params: { gameId: String(gameId) } });

  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.closest("[data-friend-detail]")?.scrollIntoView({ block: "start", behavior: scrollBehavior() });
  }, []);

  const cancelRemoval = () => {
    setConfirming(false);
    requestAnimationFrame(() => document.getElementById("remove-friend")?.focus());
  };

  const remove = () => action.mutate({ kind: "end", otherId: card.id }, { onSuccess: onBack });

  return (
    <div data-friend-detail className="flex scroll-mt-28 flex-col gap-8">
      <div>
        <Button variant="ghost" size="sm" onClick={onBack}>
          ← Wszyscy znajomi
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-x-7 gap-y-5">
        <Avatar name={card.username} size="lg" status={card.playing?.liveSince ? "playing" : undefined} />
        <div className="flex min-w-0 flex-col gap-1">
          <h2 ref={heading} tabIndex={-1} className="wrap-anywhere outline-none font-display text-[32px] leading-[38px] font-extrabold tracking-tight">{card.username}</h2>
          <span className="text-[15px] leading-[22px] font-medium wrap-anywhere">{statusLabel(card)}</span>
          {card.playing?.liveSince && <span className="text-[13px] leading-[18px] text-muted-foreground">Początek: {relativeTime(card.playing.liveSince)}, przez Steam</span>}
          {card.playing && <span className="text-[13px] leading-[18px] text-muted-foreground">Znajomi od {sinceLabel(card.since)}</span>}
        </div>
        <div className="sm:ml-auto">
          <MatchRing value={card.match} />
        </div>
      </div>
      {card.done === null && <p className="text-muted-foreground">{card.username} ukrywa swoje listy i oceny.</p>}
      <div className="flex flex-wrap gap-3">
        <StatTile value={String(card.done ?? "–")} label="Ukończone" />
        <StatTile value={String(card.rated ?? "–")} label="Ocenione" />
        <StatTile value={String(detail.data?.common.length ?? "–")} label="Wspólne gry" />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="flex min-w-0 flex-col gap-3">
          <h3 className="font-display text-xl leading-[26px] font-bold">Ostatnia aktywność</h3>
          {detail.isError && <LoadError text="Nie udało się wczytać aktywności." onRetry={() => detail.refetch()} />}
          {detail.isPending && <RowSkeletons />}
          {detail.data?.events.length === 0 && <p className="text-muted-foreground">Brak aktywności do pokazania.</p>}
          <div className="flex flex-col gap-0.5">
            {detail.data?.events.map((event) => (
              <ActivityItem
                key={`${event.kind}-${event.gameId}`}
                name={event.username}
                when={relativeTime(event.createdAt)}
                kind={event.kind}
                score={event.score}
                game={{ title: event.gameName, cover: event.cover }}
                onOpen={() => openGame(event.gameId)}
              />
            ))}
          </div>
        </section>

        <aside className="flex min-w-0 flex-col gap-4">
          <Panel title="Wspólne gry">
            {detail.isPending && <Skeleton aria-hidden className="h-8 rounded-full" />}
            {detail.data?.common.length === 0 && <p className="text-sm text-muted-foreground">Jeszcze nie macie wspólnych gier na listach.</p>}
            <div className="flex flex-wrap gap-2">
              {detail.data?.common.map((game) => (
                <button key={game.id} type="button" onClick={() => openGame(game.id)} className="rounded-full bg-accent px-4 py-1.5 text-[13px] leading-[18px] font-semibold hover:brightness-110">
                  {game.name}
                </button>
              ))}
            </div>
          </Panel>
          <Panel title="Opcje">
            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-[15px] leading-[22px] font-semibold">Wycisz aktywność</span>
                <span className="text-[13px] leading-[18px] text-muted-foreground">Ukryj tę osobę w kanale aktywności.</span>
              </div>
              <Switch label="Wycisz aktywność" checked={card.muted} onChange={(checked) => action.mutate({ kind: checked ? "mute" : "unmute", otherId: card.id })} />
            </div>
            {confirming ? (
              <div className="flex flex-col gap-3">
                <p className="text-sm leading-[21px] text-muted-foreground">Na pewno usunąć {card.username}? Przestaniecie widzieć swoje listy i oceny.</p>
                <div className="flex gap-2">
                  <Button size="sm" onClick={remove} disabled={action.isPending}>
                    Tak, usuń
                  </Button>
                  <Button autoFocus variant="ghost" size="sm" onClick={cancelRemoval}>
                    Anuluj
                  </Button>
                </div>
              </div>
            ) : (
              <div>
                <Button id="remove-friend" variant="secondary" onClick={() => setConfirming(true)}>
                  Usuń ze znajomych
                </Button>
              </div>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
