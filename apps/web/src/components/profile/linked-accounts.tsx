import { Button, Skeleton, Switch } from "@playdary/design-system";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useStartSteamLink, useSteamAccount, useSteamAction } from "../../lib/steam";
import { LoadError } from "../load-error";
import { Panel } from "../panel";
import { SteamVisibilityHelp } from "../steam-visibility-help";

const SETTINGS = [
  { key: "show_playing", label: "Pokazuj, w co teraz gram", description: "Widzą to osoby, które mogą oglądać Twoje listy i oceny." },
  { key: "auto_list", label: "Dodawaj gry do listy „Gram”", description: "Gdy w ciągu 2 tygodni zagrasz w grę co najmniej godzinę." },
] as const;

export function LinkedAccounts({ userId }: { userId: string }) {
  const account = useSteamAccount(userId);
  const start = useStartSteamLink();
  const action = useSteamAction(userId);
  const [confirming, setConfirming] = useState(false);
  const steam = account.data;
  const values = { show_playing: steam?.showPlaying ?? false, auto_list: steam?.autoList ?? false };

  return (
    <Panel title="Połączone konta">
      {account.isPending && <Skeleton aria-hidden className="h-16 rounded-lg" />}
      {account.isError && <LoadError text="Nie udało się wczytać połączonych kont." onRetry={() => account.refetch()} />}
      {account.isSuccess && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 flex-1 basis-48 flex-col gap-0.5">
            <span className="text-[15px] leading-[22px] font-semibold">Steam</span>
            <span className={`text-[13px] leading-[18px] wrap-anywhere ${steam ? "font-medium text-success" : "text-muted-foreground"}`}>
              {steam ? (steam.name ? `Połączono jako ${steam.name}` : "Połączono") : "Pokaż, w co teraz grasz, i uzupełniaj listę „Gram” bez wpisywania."}
            </span>
          </div>
          {steam ? (
            !confirming && (
              <Button variant="outline" size="sm" onClick={() => setConfirming(true)}>
                Rozłącz
              </Button>
            )
          ) : (
            <Button size="sm" disabled={start.isPending} onClick={() => start.mutate()}>
              Połącz ze Steam
            </Button>
          )}
        </div>
      )}
      {steam && confirming && (
        <div className="flex flex-col gap-3">
          <p className="text-sm leading-[21px] text-muted-foreground">Usuniemy numer konta Steam, status i czas gry. Twoje listy i oceny zostaną.</p>
          <div className="flex gap-2">
            <Button size="sm" disabled={action.isPending} onClick={() => action.mutate({ kind: "unlink" }, { onSuccess: () => setConfirming(false) })}>
              Tak, rozłącz
            </Button>
            <Button autoFocus variant="ghost" size="sm" onClick={() => setConfirming(false)}>
              Anuluj
            </Button>
          </div>
        </div>
      )}
      {steam && (steam.profileVisible === false || steam.gamesVisible === false) && <SteamVisibilityHelp busy={action.isPending} onRetry={() => action.mutate({ kind: "refresh" })} />}
      {steam && !steam.reviewed && steam.gamesVisible && (
        <p className="text-sm leading-[21px]">
          <Link to="/connect/steam" className="font-semibold text-primary underline">
            Wybierz gry do listy „Gram”
          </Link>
          <span className="text-muted-foreground">, żeby włączyć automatyczne dodawanie.</span>
        </p>
      )}
      {steam &&
        SETTINGS.map((row) => (
          <div key={row.key} className="flex items-center justify-between gap-4 border-t border-border pt-4">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[15px] leading-[22px] font-semibold">{row.label}</span>
              <span className="text-[13px] leading-[18px] text-muted-foreground">{row.description}</span>
            </div>
            <Switch label={row.label} checked={values[row.key]} onChange={(checked) => action.mutate({ kind: "settings", patch: { [row.key]: checked } })} />
          </div>
        ))}
      {!steam && account.isSuccess && (
        <p className="text-[13px] leading-[18px] text-muted-foreground">
          Zapisujemy numer konta Steam, uruchomioną grę i czas gry, a status sprawdzamy co 5 minut.{" "}
          <Link to="/privacy" className="underline hover:text-foreground">
            Polityka prywatności
          </Link>
        </p>
      )}
    </Panel>
  );
}
