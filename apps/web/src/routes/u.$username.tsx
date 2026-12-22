import { Avatar, Button, PageHero, Skeleton } from "@playdary/design-system";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AppShell } from "../components/app-shell";
import { LoadError } from "../components/load-error";
import { UserActions } from "../components/user-actions";
import { requireSession } from "../lib/auth";
import { mutualLabel, useSearchUsers } from "../lib/friends";
import { useProfile } from "../lib/profile";

export const Route = createFileRoute("/u/$username")({
  beforeLoad: async ({ location }) => ({ session: await requireSession(location) }),
  component: UserInvite,
});

function UserInvite() {
  const { session } = Route.useRouteContext();
  const { username } = Route.useParams();
  const navigate = useNavigate();
  const own = useProfile(session.user.id);
  const results = useSearchUsers(username);
  const found = results.data?.find((user) => user.username.toLowerCase() === username.toLowerCase());
  const isSelf = own.data?.username.toLowerCase() === username.toLowerCase();
  const loading = own.isPending || results.isLoading;

  return (
    <AppShell session={session} title={username} active="friends">
      <PageHero className="pb-[104px]" contentClassName="flex-row flex-wrap items-center gap-x-7 gap-y-5">
        <Avatar name={username} size="lg" />
        <div className="flex max-w-full min-w-0 flex-col gap-3">
          <h1 className="font-display text-[clamp(30px,8vw,40px)] leading-[1.1] font-extrabold tracking-tight wrap-anywhere">{username}</h1>
          {loading && <Skeleton aria-hidden className="h-10 w-40" />}
          {!loading && isSelf && (
            <div>
              <Button variant="secondary" onClick={() => navigate({ to: "/profile" })}>
                To Twój profil
              </Button>
            </div>
          )}
          {!loading && !isSelf && found && (
            <div className="flex flex-wrap items-center gap-3">
              <UserActions userId={session.user.id} user={found} />
              {found.mutual > 0 && <span className="text-sm text-muted-foreground">{mutualLabel(found.mutual)}</span>}
            </div>
          )}
          {!loading && !results.isError && !isSelf && !found && <p role="status" className="text-muted-foreground">Nie znaleziono użytkownika o tej nazwie.</p>}
          {results.isError && <LoadError text="Nie udało się wczytać użytkownika." onRetry={() => results.refetch()} />}
        </div>
      </PageHero>
    </AppShell>
  );
}
