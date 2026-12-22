const RULES = new Intl.PluralRules("pl");

export const plural = (n: number, one: string, few: string, many: string) => {
  const form = RULES.select(n);
  return form === "one" ? one : form === "few" ? few : many;
};

export const waitingLabel = (n: number) => `${n.toLocaleString("pl-PL")} ${n === 1 ? "oczekujący" : "oczekujących"}`;
