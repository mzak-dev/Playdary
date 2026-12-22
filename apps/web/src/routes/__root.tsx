import { Toaster } from "@playdary/design-system";
import { Link, Outlet, createRootRoute, useRouterState } from "@tanstack/react-router";
import { AiChat } from "../components/ai-chat";
import { useDocumentTitle } from "../lib/document-title";
import { useSession } from "../lib/session";

export const Route = createRootRoute({ component: Root, notFoundComponent: NotFound });

const SIGNED_OUT_PATHS = ["/login", "/reset-password"];

function Root() {
  const session = useSession();
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <>
      <Outlet />
      <Toaster />
      {session && !SIGNED_OUT_PATHS.includes(pathname) && <AiChat key={session.user.id} />}
    </>
  );
}

function NotFound() {
  useDocumentTitle("Nie znaleziono strony");

  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <span className="font-display text-lg font-extrabold">Playdary</span>
        <h1 className="font-display text-[clamp(28px,8vw,40px)] leading-[1.1] font-extrabold tracking-tight">Nie znaleziono strony</h1>
        <p className="text-muted-foreground">Ten adres nie prowadzi do żadnej strony. Link mógł się zmienić albo zawiera błąd.</p>
        <Link to="/" className="inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:brightness-110">
          Przejdź na stronę główną
        </Link>
      </div>
    </main>
  );
}
