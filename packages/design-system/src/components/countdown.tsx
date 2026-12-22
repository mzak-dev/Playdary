import { useSyncExternalStore } from "react";
import { NO_RELEASE_DATE } from "../lib/release-label";

const SECOND = 1000;
const MINUTE = 60_000;

const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  timer ??= setInterval(() => listeners.forEach((notify) => notify()), SECOND);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    clearInterval(timer);
    timer = undefined;
  };
};

const roundedNow = (step: number) => Math.floor(Date.now() / step) * step;
const currentSecond = () => roundedNow(SECOND);
const currentMinute = () => roundedNow(MINUTE);

const pad = (n: number) => String(n).padStart(2, "0");

export function Countdown({ to, compact = false }: { to: number | null; compact?: boolean }) {
  const now = useSyncExternalStore(subscribe, compact ? currentMinute : currentSecond);

  if (!to) return <span className="text-[13px] text-muted-foreground">{NO_RELEASE_DATE}</span>;
  const diff = to - now;
  if (diff <= 0) return <span className="text-sm font-bold text-success">Już dostępna</span>;

  const seconds = Math.floor(diff / 1000);
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (compact) {
    return (
      <span role="timer" className="font-display text-sm font-bold text-primary tabular-nums">
        {days} d {pad(hours)} h {pad(minutes)} min
      </span>
    );
  }

  const segments = [
    [String(days), "dni"],
    [pad(hours), "godz."],
    [pad(minutes), "min"],
    [pad(seconds % 60), "sek"],
  ] as const;

  return (
    <div role="timer" className="inline-flex max-w-full gap-1.5 sm:gap-2">
      {segments.map(([value, unit]) => (
        <div key={unit} className="flex min-w-13 flex-col items-center rounded-md bg-secondary px-1.5 py-2 sm:min-w-14">
          <span className="font-display text-xl leading-7 font-bold tabular-nums sm:text-[28px]">{value}</span>
          <span className="mt-1 text-[11px] tracking-wider text-muted-foreground uppercase">{unit}</span>
        </div>
      ))}
    </div>
  );
}
