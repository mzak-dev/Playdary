import { Button, Tag } from "@playdary/design-system";
import { useFriendAction, type FoundUser } from "../lib/friends";

export function UserActions({ userId, user }: { userId: string; user: FoundUser }) {
  const action = useFriendAction(userId);

  if (user.relation === "friend") return <Tag className="bg-accent">Znajomy</Tag>;
  if (user.relation === "outgoing") return <Tag className="bg-accent">Wysłano</Tag>;

  return (
    <Button size="sm" disabled={action.isPending} onClick={() => action.mutate({ kind: user.relation === "incoming" ? "accept" : "send", otherId: user.id })}>
      {user.relation === "incoming" ? "Akceptuj" : "Dodaj"}
    </Button>
  );
}
