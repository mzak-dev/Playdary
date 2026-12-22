import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { claimedSteamId, isConfirmedBySteam, loginUrl } from "../_shared/steam.ts";
import { syncPresence, syncRecentGames } from "../_shared/sync.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const APP_URL = Deno.env.get("APP_URL") ?? "https://mzak-dev.github.io/Playdary/";
const REFRESH_COOLDOWN_MS = 30_000;

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const returnTo = (state: string) => `${APP_URL}connect/steam?state=${state}`;

const asStrings = (value: unknown) =>
  Object.fromEntries(Object.entries((value ?? {}) as Record<string, unknown>).filter((entry): entry is [string, string] => typeof entry[1] === "string"));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  const key = Deno.env.get("STEAM_API_KEY");
  if (!key) return reply({ error: "unavailable" }, 503);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: auth } = await admin.auth.getUser((req.headers.get("Authorization") ?? "").replace(/^Bearer /, ""));
  const user = auth.user;
  if (!user) return reply({ error: "unauthorized" }, 401);

  const body = await req.json().catch(() => ({}));

  try {
    if (body.action === "start") {
      await admin.from("link_states").delete().or(`user_id.eq.${user.id},expires_at.lt.${new Date().toISOString()}`);
      const { data, error } = await admin.from("link_states").insert({ user_id: user.id }).select("state").single();
      if (error) throw error;
      return reply({ url: loginUrl(returnTo(data.state)) });
    }

    if (body.action === "finish") {
      const params = asStrings(body.params);
      if (!/^[0-9a-f-]{36}$/.test(params.state ?? "")) return reply({ error: "expired" }, 400);
      const { data: state } = await admin
        .from("link_states")
        .delete()
        .eq("state", params.state)
        .eq("user_id", user.id)
        .gt("expires_at", new Date().toISOString())
        .select("state")
        .maybeSingle();
      if (!state) return reply({ error: "expired" }, 400);

      const steamId = claimedSteamId(params, returnTo(state.state));
      if (!steamId || !(await isConfirmedBySteam(params))) return reply({ error: "rejected" }, 400);

      const { error } = await admin.from("linked_accounts").insert({ user_id: user.id, provider: "steam", external_id: steamId });
      if (error?.code === "23505") {
        const { data: own } = await admin.from("linked_accounts").select("external_id").eq("user_id", user.id).eq("provider", "steam").maybeSingle();
        if (own?.external_id !== steamId) return reply({ error: own ? "already_linked" : "taken" }, 409);
      } else if (error) throw error;
      await syncPresence(admin, key, [steamId]).catch((cause) => console.error("presence", cause));
      await syncRecentGames(admin, key, user.id, steamId).catch((cause) => console.error("recent", cause));
      return reply({ linked: true });
    }

    if (body.action === "refresh") {
      const { data: account } = await admin.from("linked_accounts").select("external_id, games_synced_at").eq("user_id", user.id).eq("provider", "steam").maybeSingle();
      if (!account) return reply({ error: "not_linked" }, 404);
      if (account.games_synced_at && Date.now() - Date.parse(account.games_synced_at) < REFRESH_COOLDOWN_MS) return reply({ error: "too_soon" }, 429);
      await syncPresence(admin, key, [account.external_id]);
      await syncRecentGames(admin, key, user.id, account.external_id);
      return reply({ linked: true });
    }
  } catch (cause) {
    console.error("steam-link", cause);
    return reply({ error: "failed" }, 502);
  }

  return reply({ error: "unknown_action" }, 400);
});
