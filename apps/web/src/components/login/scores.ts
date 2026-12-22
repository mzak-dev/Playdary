export type Scores = Readonly<Record<number, number>>;

export const FRIEND_SCORES = [9, 6, 8];

export function tasteMatch(gameIds: number[], scores: Scores) {
  const gaps = gameIds.flatMap((id, i) => (scores[id] ? [Math.abs(scores[id] - FRIEND_SCORES[i]!)] : []));
  return gaps.length ? 1 - gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length / 9 : null;
}
