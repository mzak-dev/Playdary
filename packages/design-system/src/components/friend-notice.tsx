import { Eye, Star } from "lucide-react";
import { cn } from "../lib/cn";
import { plural } from "../lib/plural";
import type { Friend } from "../types";
import { Avatar } from "./avatar";

type FriendNoticeProps = Friend & { compact?: boolean };

const noticeText = (kind: Friend["kind"], rest: number, score: number | undefined, compact: boolean) => {
  if (compact) {
    if (kind === "rated") return rest > 0 ? ` +${rest} z oceną` : score ? ` · ocena ${score}/10` : " · z oceną";
    return rest > 0 ? ` +${rest} obserwują` : " obserwuje";
  }
  const others = rest > 0 ? ` i jeszcze ${rest} ${plural(rest, "osoba", "osoby", "osób")}` : "";
  if (kind === "rated") return rest > 0 ? `${others} z oceną tej gry` : score ? ` · ocena tej gry: ${score}/10` : " · z oceną tej gry";
  return rest > 0 ? `${others} też obserwują tę grę` : " też obserwuje tę grę";
};

export function FriendNotice({ kind, users, compact = false }: FriendNoticeProps) {
  const [first] = users;
  if (!first) return null;
  const Icon = kind === "rated" ? Star : Eye;

  return (
    <p
      className={cn(
        "flex max-w-full min-w-0 items-center gap-x-2.5 gap-y-1 bg-secondary text-[13px] leading-[18px] font-medium text-muted-foreground",
        compact ? "rounded-md px-2 py-1.5" : "flex-wrap rounded-2xl py-1.5 pr-3.5 pl-1.5",
      )}
    >
      <span aria-hidden className="flex shrink-0">
        {users.slice(0, compact ? 1 : 3).map((user) => (
          <Avatar key={user.name} name={user.name} size="sm" className="-ml-2 ring-2 ring-secondary first:ml-0" />
        ))}
      </span>
      {!compact && <Icon aria-hidden className="size-4 shrink-0 text-primary" />}
      <span className={cn("flex-1 wrap-anywhere", compact ? "min-w-0" : "min-w-[14ch]")}>
        <strong className="font-bold text-foreground">{first.name}</strong>
        {noticeText(kind, users.length - 1, first.score, compact)}
      </span>
    </p>
  );
}
