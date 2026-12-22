import { showToast } from "@playdary/design-system";
import { MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { isSigningOut } from "./lib/auth";
import { supabase } from "./lib/supabase";
import { applyStoredTheme } from "./lib/theme";
import { routeTree } from "./routeTree.gen";

const router = createRouter({ routeTree, basepath: import.meta.env.BASE_URL, scrollRestoration: true });
const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    onError: (_error, _variables, _context, mutation) => {
      if (!mutation.meta?.silent) showToast("Nie udało się zapisać zmiany. Spróbuj ponownie.");
    },
  }),
});

applyStoredTheme();

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

supabase.auth.onAuthStateChange((event) => {
  if (event !== "SIGNED_OUT") return;
  const deliberate = isSigningOut();
  setTimeout(() => {
    queryClient.clear();
    if (!deliberate) void router.invalidate();
  });
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);

const preloadRoutes = () => Object.values(router.routesById).forEach((route) => void router.loadRouteChunk(route)?.catch(() => undefined));
window.addEventListener("load", () => setTimeout(preloadRoutes, 2000));
