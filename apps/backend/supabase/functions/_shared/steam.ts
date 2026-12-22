export type Player = { id: string; name: string | null; visible: boolean; app: string | null; title: string | null };
export type PlayedGame = { app: string; title: string; total: number; recent: number };
export type RecentGames = { visible: boolean; games: PlayedGame[] };

const API = "https://api.steampowered.com";
const LOGIN = "https://steamcommunity.com/openid/login";
const OPENID = "http://specs.openid.net/auth/2.0";
const SELECT = `${OPENID}/identifier_select`;
const REQUIRED_SIGNED = ["op_endpoint", "claimed_id", "identity", "return_to", "response_nonce", "assoc_handle"];

export const PLAYERS_PER_CALL = 100;

export function loginUrl(returnTo: string) {
  const url = new URL(LOGIN);
  url.search = new URLSearchParams({
    "openid.ns": OPENID,
    "openid.mode": "checkid_setup",
    "openid.claimed_id": SELECT,
    "openid.identity": SELECT,
    "openid.return_to": returnTo,
    "openid.realm": new URL(returnTo).origin,
  }).toString();
  return url.toString();
}

export function claimedSteamId(params: Record<string, string>, returnTo: string) {
  const signed = (params["openid.signed"] ?? "").split(",");
  const claimed = params["openid.claimed_id"] ?? "";
  if (params["openid.ns"] !== OPENID || params["openid.mode"] !== "id_res") return null;
  if (params["openid.op_endpoint"] !== LOGIN || params["openid.return_to"] !== returnTo) return null;
  if (claimed !== params["openid.identity"] || !REQUIRED_SIGNED.every((field) => signed.includes(field))) return null;
  return claimed.match(/^https?:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/)?.[1] ?? null;
}

export async function isConfirmedBySteam(params: Record<string, string>) {
  const fields = Object.entries(params).filter(([key]) => key.startsWith("openid."));
  const response = await fetch(LOGIN, {
    method: "POST",
    body: new URLSearchParams({ ...Object.fromEntries(fields), "openid.mode": "check_authentication" }),
    signal: AbortSignal.timeout(10_000),
  });
  return response.ok && /^is_valid:true$/m.test(await response.text());
}

async function call<T>(path: string, params: Record<string, string>): Promise<T> {
  // Network errors quote the full URL, which holds the API key.
  const response = await fetch(`${API}/${path}?${new URLSearchParams(params)}`, { signal: AbortSignal.timeout(10_000) }).catch(() => {
    throw new Error("steam unreachable");
  });
  if (!response.ok) throw new Error(`steam ${response.status}`);
  return ((await response.json()) as { response: T }).response;
}

type Summary = { steamid: string; personaname?: string; communityvisibilitystate?: number; gameid?: string; gameextrainfo?: string };

export const toPlayer = (summary: Summary): Player => ({
  id: summary.steamid,
  name: summary.personaname ?? null,
  visible: summary.communityvisibilitystate === 3,
  app: summary.gameextrainfo ? (summary.gameid ?? null) : null,
  title: summary.gameextrainfo ?? null,
});

export async function fetchPlayers(key: string, ids: string[]) {
  const { players } = await call<{ players?: Summary[] }>("ISteamUser/GetPlayerSummaries/v2/", { key, steamids: ids.join(",") });
  return (players ?? []).map(toPlayer);
}

type Recent = { total_count?: number; games?: { appid: number; name?: string; playtime_forever?: number; playtime_2weeks?: number }[] };

export const toRecentGames = (recent: Recent): RecentGames => ({
  visible: recent.total_count !== undefined,
  games: (recent.games ?? []).flatMap((game) =>
    game.name ? [{ app: String(game.appid), title: game.name, total: game.playtime_forever ?? 0, recent: game.playtime_2weeks ?? 0 }] : [],
  ),
});

export const fetchRecentGames = async (key: string, steamid: string) =>
  toRecentGames(await call<Recent>("IPlayerService/GetRecentlyPlayedGames/v1/", { key, steamid }));
