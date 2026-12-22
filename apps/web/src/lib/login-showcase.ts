import type { Game } from "@playdary/design-system";
import { useQuery } from "@tanstack/react-query";
import { toGame, type GameRow } from "./games";
import { supabase } from "./supabase";

const OFFLINE_GAMES: Game[] = [
  ["Wiedźmin 3: Dziki Gon", "RPG", 2015],
  ["Elden Ring", "RPG", 2022],
  ["Hollow Knight", "Platformówka", 2017],
  ["Portal 2", "Logiczna", 2011],
  ["Disco Elysium", "RPG", 2019],
  ["Hades", "Akcja", 2020],
  ["Celeste", "Platformówka", 2018],
  ["Cyberpunk 2077", "RPG", 2020],
  ["Stardew Valley", "Symulacja", 2016],
  ["Baldur's Gate 3", "RPG", 2023],
  ["Outer Wilds", "Przygodowa", 2019],
  ["Red Dead Redemption 2", "Przygodowa", 2018],
].map(([title, genre, year], i) => ({
  id: -1 - i,
  title: String(title),
  genres: [String(genre)],
  platforms: [],
  releaseDate: Date.UTC(Number(year), 5, 1),
  score: null,
  hypes: 0,
  cover: null,
}));

const mix = (games: Game[]) => games.map((game) => ({ game, order: Math.random() })).sort((a, b) => a.order - b.order).map(({ game }) => game);

const byRelease = (a: Game, b: Game) => a.releaseDate! - b.releaseDate!;
const byScore = (a: Game, b: Game) => (b.score ?? 0) - (a.score ?? 0);

export type LoginShowcase = { wall: Game[]; upcoming: Game[]; released: Game[] };

const toShowcase = (games: Game[]): LoginShowcase => ({
  wall: mix(games),
  upcoming: games.filter((game) => game.releaseDate! > Date.now()).sort(byRelease),
  released: games.filter((game) => game.releaseDate! <= Date.now()).sort(byScore),
});

export const OFFLINE_SHOWCASE = toShowcase(OFFLINE_GAMES);

export const useLoginShowcase = () =>
  useQuery({
    queryKey: ["login-showcase"],
    staleTime: Infinity,
    retry: 1,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("login_showcase");
      if (error) throw new Error(error.message);
      const games = (data as GameRow[]).map(toGame);
      return games.length < OFFLINE_GAMES.length ? OFFLINE_SHOWCASE : toShowcase(games);
    },
  });
