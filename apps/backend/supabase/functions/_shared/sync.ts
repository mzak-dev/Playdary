import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { fetchPlayers, fetchRecentGames } from "./steam.ts";

const must = <T>({ data, error }: { data: T; error: { message: string } | null }) => {
  if (error) throw new Error(error.message);
  return data;
};

export const syncPresence = async (admin: SupabaseClient, key: string, ids: string[]) =>
  must(await admin.rpc("record_presence", { p_players: await fetchPlayers(key, ids) }));

export async function syncRecentGames(admin: SupabaseClient, key: string, userId: string, steamId: string) {
  const { visible, games } = await fetchRecentGames(key, steamId);
  must(await admin.rpc("record_played", { p_user: userId, p_visible: visible, p_games: games }));
}
