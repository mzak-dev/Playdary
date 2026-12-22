import { showToast } from "@playdary/design-system";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { supabase } from "./supabase";

export type SteamAccount = { name: string | null; profileVisible: boolean | null; gamesVisible: boolean | null; showPlaying: boolean; autoList: boolean; reviewed: boolean };
export type PlayedGame = { key: string; gameId: number | null; title: string; cover: string | null; minutesRecent: number; minutesTotal: number };
export type LiveGame = { gameId: number | null; title: string; since: number };
export type PlayPrompt = { kind: "finished" | "return"; gameId: number; title: string; cover: string | null };

export const LIST_THRESHOLD_MINUTES = 60;
const LIVE_TTL = 15 * 60_000;
export const LIVE_REFRESH = 60_000;
const RECHECK_AFTER = 30_000;

const STEAM_ERRORS: Record<string, string> = {
  unavailable: "Łączenie ze Steam nie jest jeszcze włączone. Spróbuj później.",
  expired: "Ten link do połączenia wygasł. Zacznij łączenie od nowa.",
  rejected: "Steam nie potwierdził logowania. Spróbuj ponownie.",
  taken: "To konto Steam jest już połączone z innym kontem Playdary.",
  already_linked: "Masz już połączone inne konto Steam. Najpierw je rozłącz.",
  too_soon: "Przed chwilą sprawdzaliśmy Twoje konto. Odczekaj pół minuty.",
};
const FALLBACK = "Nie udało się połączyć ze Steam. Spróbuj ponownie.";

async function callSteam<T>(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke<T>("steam-link", { body });
  if (error) {
    const code = error instanceof FunctionsHttpError ? ((await error.context.json().catch(() => null)) as { error?: string } | null)?.error : undefined;
    throw new Error(STEAM_ERRORS[code ?? ""] ?? FALLBACK);
  }
  return data as T;
}

const steamKey = (userId: string) => ["steam", userId];

const reloadSteamData = (client: QueryClient, userId: string) =>
  Promise.all([steamKey(userId), ["lists", userId], ["lists-games", userId], ["profile-stats", userId], ["games", "browse"]].map((queryKey) => client.invalidateQueries({ queryKey })));

export const useSteamAccount = (userId: string) =>
  useQuery({
    queryKey: [...steamKey(userId), "account"],
    queryFn: async (): Promise<SteamAccount | null> => {
      const { data, error } = await supabase
        .from("linked_accounts")
        .select("name:display_name, profileVisible:profile_visible, gamesVisible:games_visible, showPlaying:show_playing, autoList:auto_list, reviewed")
        .eq("provider", "steam")
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
  });

type CoverRow = { name: string; cover: string | null } | null;

export const usePlayedGames = (userId: string, enabled = true) =>
  useQuery({
    queryKey: [...steamKey(userId), "played"],
    enabled,
    queryFn: async (): Promise<PlayedGame[]> => {
      const { data, error } = await supabase
        .from("played_games")
        .select("external_id, game_id, title, minutes_2w, minutes_total, game:games(name, cover:data->>cover)")
        .gt("minutes_2w", 0)
        .order("minutes_2w", { ascending: false });
      if (error) throw new Error(error.message);
      return (data as unknown as { external_id: string; game_id: number | null; title: string; minutes_2w: number; minutes_total: number; game: CoverRow }[]).map((row) => ({
        key: row.external_id,
        gameId: row.game_id,
        title: row.game?.name ?? row.title,
        cover: row.game?.cover ?? null,
        minutesRecent: row.minutes_2w,
        minutesTotal: row.minutes_total,
      }));
    },
  });

export const useLiveGame = (userId: string, enabled = true) =>
  useQuery({
    queryKey: [...steamKey(userId), "live"],
    enabled,
    refetchInterval: LIVE_REFRESH,
    queryFn: async (): Promise<LiveGame | null> => {
      const { data, error } = await supabase
        .from("now_playing")
        .select("game_id, title, started_at, game:games(name)")
        .gt("seen_at", new Date(Date.now() - LIVE_TTL).toISOString())
        .maybeSingle();
      if (error) throw new Error(error.message);
      const row = data as unknown as { game_id: number | null; title: string; started_at: string; game: { name: string } | null } | null;
      return row && { gameId: row.game_id, title: row.game?.name ?? row.title, since: Date.parse(row.started_at) };
    },
  });

export const usePlayPrompts = (userId: string, enabled = true) =>
  useQuery({
    queryKey: [...steamKey(userId), "prompts"],
    enabled,
    queryFn: async (): Promise<PlayPrompt[]> => {
      const { data, error } = await supabase.rpc("play_prompts");
      if (error) throw new Error(error.message);
      return (data as { kind: PlayPrompt["kind"]; game_id: number; title: string; cover: string | null }[]).map((row) => ({ kind: row.kind, gameId: row.game_id, title: row.title, cover: row.cover }));
    },
  });

export const useStartSteamLink = () =>
  useMutation({
    meta: { silent: true },
    mutationFn: () => callSteam<{ url: string }>({ action: "start" }),
    onSuccess: ({ url }) => window.location.assign(url),
    onError: (error) => showToast(error.message),
  });

export function useFinishSteamLink(userId: string, params: Record<string, string> | null) {
  const client = useQueryClient();
  return useQuery({
    queryKey: ["steam-finish", params?.state],
    enabled: params !== null,
    staleTime: Infinity,
    retry: false,
    refetchOnReconnect: false,
    queryFn: async () => {
      await callSteam({ action: "finish", params });
      await client.invalidateQueries({ queryKey: steamKey(userId) });
      return true;
    },
  });
}

export function useSteamRecheck(userId: string, enabled: boolean) {
  const client = useQueryClient();
  useQuery({
    queryKey: ["steam-recheck", userId],
    enabled,
    staleTime: RECHECK_AFTER,
    queryFn: async () => {
      const { error } = await supabase.functions.invoke("steam-link", { body: { action: "refresh" } });
      if (!error) void reloadSteamData(client, userId);
      return !error;
    },
  });
}

export function useSteamAction(userId: string) {
  const client = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: async (action: { kind: "refresh" } | { kind: "unlink" } | { kind: "confirm"; games: number[] } | { kind: "dismiss"; gameId: number } | { kind: "settings"; patch: { show_playing?: boolean; auto_list?: boolean } }) => {
      if (action.kind === "refresh") return void (await callSteam({ action: "refresh" }));
      const { error } =
        action.kind === "unlink"
          ? await supabase.rpc("unlink_account", { p_provider: "steam" })
          : action.kind === "confirm"
            ? await supabase.rpc("confirm_played_games", { p_games: action.games })
            : action.kind === "dismiss"
              ? await supabase.rpc("dismiss_play_prompt", { p_game_id: action.gameId })
              : await supabase.from("linked_accounts").update(action.patch).eq("user_id", userId).eq("provider", "steam");
      if (error) throw new Error("Nie udało się zapisać zmiany. Spróbuj ponownie.");
    },
    onError: (error) => showToast(error.message),
    onSettled: () => reloadSteamData(client, userId),
  });
}

export const playtime = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${Math.round(minutes / 60)} godz.`);
