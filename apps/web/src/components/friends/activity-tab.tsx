import { ActivityItem, Avatar, Button, SegmentedControl, Skeleton, type ActivityKind } from "@playdary/design-system";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { PRIVACY, useProfile } from "../../lib/profile";
import { playingLabel, relativeTime, useFriendActivity, useFriendCards } from "../../lib/friends";
import { LoadError } from "../load-error";
import { RowSkeletons } from "./row-skeletons";
import { Panel, SectionHeading } from "../panel";

const FILTERS = ["Wszystko", "Oceny", "Ukończone", "Obserwowane"] as const;

const KINDS: Record<(typeof FILTERS)[number], ActivityKind[] | null> = {
  Wszystko: null,
  Oceny: ["rated"],
  Ukończone: ["done"],
  Obserwowane: ["follow", "wish"],
};

const privacyLabel = (value: string | undefined) => Object.keys(PRIVACY).find((label) => PRIVACY[label] === value) ?? "Znajomi";

export function ActivityTab({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const cards = useFriendCards();
  const profile = useProfile(userId);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Wszystko");
  const activity = useFriendActivity(KINDS[filter]);
  const events = activity.data ?? [];
  const playing = (cards.data ?? []).filter((card) => card.playing).sort((a, b) => Number(Boolean(b.playing?.liveSince)) - Number(Boolean(a.playing?.liveSince)));
  const openGame = (gameId: number) => navigate({ to: "/games/$gameId", params: { gameId: String(gameId) } });

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionHeading>Aktywność znajomych</SectionHeading>
          <SegmentedControl label="Filtr aktywności" items={FILTERS} value={filter} onChange={setFilter} />
        </div>
        {activity.isError && <LoadError text="Nie udało się wczytać aktywności." onRetry={() => activity.refetch()} />}
        {activity.isPending && <RowSkeletons />}
        {activity.data && events.length === 0 && (
          <div className="flex flex-col items-start gap-4 py-6 text-muted-foreground">
            {cards.data?.length === 0 ? (
              <>
                <p>Nie masz jeszcze znajomych. Gdy kogoś dodasz, zobaczysz tu, w co gra i co ocenia.</p>
                <Button onClick={() => navigate({ to: "/friends", search: { tab: "Dodaj" } })}>Dodaj znajomych</Button>
              </>
            ) : (
              <p>{filter === "Wszystko" ? "Znajomi nie mają jeszcze żadnej aktywności." : "Brak aktywności w tej kategorii."} Gdy coś ocenią, ukończą lub zaczną obserwować, zobaczysz to tutaj.</p>
            )}
          </div>
        )}
        <div className="flex flex-col gap-0.5">
          {events.map((event) => (
            <ActivityItem
              key={`${event.friendId}-${event.kind}-${event.gameId}`}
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
        <Panel title="W co grają">
          {cards.isPending && <Skeleton aria-hidden className="h-10" />}
          {cards.isError && <LoadError text="Nie udało się wczytać znajomych." onRetry={() => cards.refetch()} />}
          {cards.data && playing.length === 0 && <p className="text-sm text-muted-foreground">Znajomi nie mają teraz żadnej gry w toku.</p>}
          <div className="flex flex-col gap-3.5">
            {playing.map((card) => (
              <button key={card.id} type="button" disabled={!card.playing?.id} onClick={() => card.playing?.id && openGame(card.playing.id)} className="flex items-center gap-3 text-left">
                <Avatar name={card.username} status={card.playing?.liveSince ? "playing" : undefined} />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[15px] leading-[22px] font-semibold">{card.username}</span>
                  <span className="truncate text-[13px] leading-[18px] text-muted-foreground">{playingLabel(card)}</span>
                </span>
              </button>
            ))}
          </div>
        </Panel>
        <Panel title="Prywatność">
          <p className="text-sm leading-[21px] text-muted-foreground">
            Twoje listy i oceny widzą: <strong className="text-foreground">{privacyLabel(profile.data?.privacy)}</strong>. Znajomi dowiadują się, gdy coś ocenisz lub ukończysz.
          </p>
          <div>
            <Button variant="secondary" size="sm" onClick={() => navigate({ to: "/profile", search: { section: "Ustawienia" } })}>
              Zmień w ustawieniach
            </Button>
          </div>
        </Panel>
      </aside>
    </div>
  );
}
