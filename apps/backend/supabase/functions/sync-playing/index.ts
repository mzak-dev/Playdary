import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { PLAYERS_PER_CALL } from "../_shared/steam.ts";
import { syncPresence, syncRecentGames } from "../_shared/sync.ts";

const MAX_ACCOUNTS = 1000;
const MAX_LIBRARIES = 100;
const PARALLEL = 5;

const chunks = <T>(items: T[], size: number) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

Deno.serve(async (req) => {
  const key = Deno.env.get("STEAM_API_KEY");
  if (!key) return new Response("Missing key", { status: 503 });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: allowed } = await admin.rpc("is_sync_secret", { p_secret: req.headers.get("x-sync-secret") ?? "" });
  if (!allowed) return new Response("Forbidden", { status: 403 });

  let failed = 0;
  const attempt = (job: Promise<unknown>) =>
    job.catch((cause) => {
      failed += 1;
      console.error("sync-playing", cause);
    });

  const { data: accounts } = await admin.rpc("steam_accounts_to_check", { p_limit: MAX_ACCOUNTS });
  const ids = ((accounts ?? []) as { external_id: string }[]).map((account) => account.external_id);
  for (const batch of chunks(ids, PLAYERS_PER_CALL)) await attempt(syncPresence(admin, key, batch));

  const { data: due } = await admin.rpc("steam_accounts_to_sync", { p_limit: MAX_LIBRARIES });
  const libraries = (due ?? []) as { user_id: string; external_id: string }[];
  for (const batch of chunks(libraries, PARALLEL)) await Promise.all(batch.map((account) => attempt(syncRecentGames(admin, key, account.user_id, account.external_id))));

  return Response.json({ checked: ids.length, synced: libraries.length, failed });
});
