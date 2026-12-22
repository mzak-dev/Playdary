import { Button, Skeleton, UserRow } from "@playdary/design-system";
import { useRef, useState } from "react";
import { mutualLabel, relativeTime, useFriendAction, useFriendRequests, type FriendRequest } from "../../lib/friends";
import { LoadError } from "../load-error";
import { SectionHeading } from "../panel";

const subtitle = (request: FriendRequest) => (request.mutual > 0 ? mutualLabel(request.mutual) : relativeTime(request.createdAt));

export function RequestsTab({ userId }: { userId: string }) {
  const requests = useFriendRequests();
  const action = useFriendAction(userId);
  const [status, setStatus] = useState("");
  const incomingHeading = useRef<HTMLHeadingElement>(null);
  const outgoingHeading = useRef<HTMLHeadingElement>(null);

  const respond = (request: FriendRequest, kind: "accept" | "end", done: string) =>
    action.mutate(
      { kind, otherId: request.id },
      {
        onSuccess: () => {
          setStatus(done);
          (request.direction === "incoming" ? incomingHeading : outgoingHeading).current?.focus();
        },
      },
    );

  const incoming = (requests.data ?? []).filter((request) => request.direction === "incoming");
  const outgoing = (requests.data ?? []).filter((request) => request.direction === "outgoing");

  return (
    <div className="flex max-w-[720px] flex-col gap-10">
      {requests.isError && <LoadError text="Nie udało się wczytać zaproszeń." onRetry={() => requests.refetch()} />}
      <p role="status" className="text-sm font-semibold text-success empty:hidden">{status}</p>

      <section className="flex flex-col gap-3.5">
        <SectionHeading ref={incomingHeading} tabIndex={-1}>Otrzymane</SectionHeading>
        {requests.isPending && <Skeleton aria-hidden className="h-16 rounded-lg" />}
        {requests.data && incoming.length === 0 && <p className="text-muted-foreground">Brak nowych zaproszeń. Gdy ktoś Cię zaprosi, pojawi się tutaj.</p>}
        {incoming.map((request) => (
          <UserRow
            key={request.id}
            name={request.username}
            subtitle={subtitle(request)}
            actions={
              <>
                <Button size="sm" disabled={action.isPending} onClick={() => respond(request, "accept", `Dodano do znajomych: ${request.username}`)}>
                  Akceptuj
                </Button>
                <Button variant="ghost" size="sm" disabled={action.isPending} onClick={() => respond(request, "end", "Odrzucono zaproszenie")}>
                  Odrzuć
                </Button>
              </>
            }
          />
        ))}
      </section>

      <section className="flex flex-col gap-3.5">
        <SectionHeading ref={outgoingHeading} tabIndex={-1}>Wysłane</SectionHeading>
        {requests.isPending && <Skeleton aria-hidden className="h-16 rounded-lg" />}
        {requests.data && outgoing.length === 0 && <p className="text-muted-foreground">Nie masz oczekujących zaproszeń. Znajdź kogoś w zakładce Dodaj.</p>}
        {outgoing.map((request) => (
          <UserRow
            key={request.id}
            name={request.username}
            subtitle={request.mutual > 0 ? mutualLabel(request.mutual) : "Oczekuje na odpowiedź"}
            actions={
              <Button variant="ghost" size="sm" disabled={action.isPending} onClick={() => respond(request, "end", "Cofnięto zaproszenie")}>
                Cofnij
              </Button>
            }
          />
        ))}
      </section>
    </div>
  );
}
