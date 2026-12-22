import { plural } from "@playdary/design-system";

export const gamesLabel = (n: number) => plural(n, "gra", "gry", "gier");
export const gamesCount = (n: number) => `${n.toLocaleString("pl-PL")} ${gamesLabel(n)}`;
