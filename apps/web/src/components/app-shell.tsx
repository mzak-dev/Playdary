import { Footer, NavBar } from "@playdary/design-system";
import type { Session } from "@supabase/supabase-js";
import { onlineManager } from "@tanstack/react-query";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { signOut } from "../lib/auth";
import { useDocumentTitle } from "../lib/document-title";
import { useServerEmbeddings } from "../lib/embed-settings";
import { useFriendRequests } from "../lib/friends";
import { useSearch } from "../lib/games";
import { useUsername } from "../lib/profile";
import { useDebounced } from "../lib/use-debounced";

const NAV_LINKS = [
  { id: "home", label: "Strona główna" },
  { id: "lists", label: "Moje listy" },
  { id: "friends", label: "Znajomi" },
];

const NAV_PATHS: Record<string, "/" | "/lists" | "/friends"> = { home: "/", lists: "/lists", friends: "/friends" };

const useOnline = () => useSyncExternalStore((listener) => onlineManager.subscribe(listener), () => onlineManager.isOnline());

type AppShellProps = { session: Session; title?: string; active?: string; children: ReactNode };

export function AppShell({ session, title, active = "home", children }: AppShellProps) {
  const navigate = useNavigate();
  const locationKey = useRouterState({ select: (state) => state.resolvedLocation?.href ?? "" });
  const user = useUsername(session);
  const online = useOnline();
  const [serverEmbeddings, setServerEmbeddings] = useServerEmbeddings();
  const [query, setQuery] = useState("");
  const trimmed = query.trim();
  const debounced = useDebounced(trimmed);
  const search = useSearch(debounced);
  const incoming = (useFriendRequests().data ?? []).filter((request) => request.direction === "incoming").length;
  const links = NAV_LINKS.map((link) => (link.id === "friends" ? { ...link, badge: incoming } : link));

  useDocumentTitle(title);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1344px] flex-col">
      <a href="#main" onClick={(event) => { event.preventDefault(); document.getElementById("main")?.focus(); }} className="sr-only z-[60] rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Przejdź do treści
      </a>
      <NavBar
        user={user}
        links={links}
        active={active}
        onNavigate={(id) => navigate({ to: NAV_PATHS[id] ?? "/" })}
        suggestions={trimmed.length > 1 ? (search.data ?? []) : []}
        searching={search.isFetching || trimmed !== debounced}
        searchFailed={search.isError}
        onSearch={setQuery}
        onPick={(id) => navigate({ to: "/games/$gameId", params: { gameId: String(id) } })}
        locationKey={locationKey}
        onSubmitSearch={(q) => navigate({ to: "/search", search: { q } })}
        serverEmbeddings={serverEmbeddings}
        onServerEmbeddingsChange={setServerEmbeddings}
        onOpenProfile={() => navigate({ to: "/profile" })}
        onSignOut={async () => {
          if (await signOut()) await navigate({ to: "/login" });
        }}
      />
      <main id="main" tabIndex={-1} className="min-w-0 flex-1 outline-none">
        {children}
      </main>
      <Footer privacyHref={`${import.meta.env.BASE_URL}privacy`} />
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-[calc(88px+env(safe-area-inset-bottom))] z-[44] flex justify-center">
        {!online && <p className="rounded-full bg-popover px-5 py-2.5 text-center text-sm font-semibold text-popover-foreground shadow-pop ring-1 ring-border">Brak połączenia. Dane wczytają się po jego przywróceniu.</p>}
      </div>
    </div>
  );
}
