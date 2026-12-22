import { Avatar, PageHero, SegmentedControl, Tag, plural } from "@playdary/design-system";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AppShell } from "../components/app-shell";
import { ActivityTab } from "../components/friends/activity-tab";
import { AddTab } from "../components/friends/add-tab";
import { FriendsTab } from "../components/friends/friends-tab";
import { RequestsTab } from "../components/friends/requests-tab";
import { requireSession } from "../lib/auth";
import { friendsCount, useFriendCards, useFriendRequests } from "../lib/friends";
import { useProfileStats } from "../lib/profile";

const TABS = ["Aktywność", "Znajomi", "Zaproszenia", "Dodaj"] as const;
type Tab = (typeof TABS)[number];

export const Route = createFileRoute("/friends")({
  beforeLoad: async ({ location }) => ({ session: await requireSession(location) }),
  validateSearch: (search: Record<string, unknown>): { tab?: Tab; friend?: string } => ({
    tab: TABS.find((tab) => tab === search.tab),
    friend: typeof search.friend === "string" ? search.friend : undefined,
  }),
  component: Friends,
});

function Friends() {
  const { session } = Route.useRouteContext();
  const { tab = "Aktywność", friend } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const userId = session.user.id;
  const stats = useProfileStats(userId);
  const friendCards = useFriendCards();
  const cards = friendCards.data ?? [];
  const requests = useFriendRequests();
  const playingNow = cards.filter((card) => card.playing?.liveSince);
  const incoming = (requests.data ?? []).filter((request) => request.direction === "incoming").length;
  const tabLabel = (item: Tab) => (item === "Zaproszenia" && incoming > 0 ? `Zaproszenia · ${incoming}` : item);
  const labels = TABS.map(tabLabel);

  return (
    <AppShell session={session} title="Znajomi" active="friends">
      <PageHero className="pb-[104px]">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <h1 className="font-display text-[clamp(32px,8vw,48px)] leading-[1.05] font-extrabold tracking-tight">Znajomi</h1>
          {cards.length > 0 && (
            <div className="flex -space-x-2">
              {cards.slice(0, 5).map((card) => (
                <Avatar key={card.id} name={card.username} status={card.playing?.liveSince ? "playing" : undefined} className="ring-2 ring-background" />
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {stats.data && <Tag>{friendsCount(stats.data.friends)}</Tag>}
            {requests.data && <Tag>Zaproszenia · {incoming}</Tag>}
            {friendCards.data && (
              <span className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <i aria-hidden className={`size-2 rounded-full ${playingNow.length ? "bg-success" : "bg-muted-foreground"}`} />
                {playingNow.length ? `${playingNow.length} ${plural(playingNow.length, "gra", "grają", "gra")} teraz` : "Nikt teraz nie gra"}
              </span>
            )}
          </div>
        </div>
        <div>
          <SegmentedControl
            label="Sekcje znajomych"
            items={labels}
            value={tabLabel(tab)}
            onChange={(label) => navigate({ search: { tab: TABS[labels.indexOf(label)] } })}
          />
        </div>
      </PageHero>

      <div className="relative z-[3] -mt-[72px] min-h-[55vh] rounded-t-xl border border-b-0 border-white/5 bg-card/90 px-4 pt-10 pb-18 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_-24px_60px_rgba(0,0,0,0.35)] sm:bg-card/70 sm:px-8 sm:backdrop-blur-xl">
        {tab === "Aktywność" && <ActivityTab userId={userId} />}
        {tab === "Znajomi" && <FriendsTab userId={userId} friendId={friend} onSelect={(id) => navigate({ search: { tab: "Znajomi", friend: id } })} />}
        {tab === "Zaproszenia" && <RequestsTab userId={userId} />}
        {tab === "Dodaj" && <AddTab userId={userId} />}
      </div>
    </AppShell>
  );
}
