import { Button } from "@playdary/design-system";

export const SteamVisibilityHelp = ({ busy, onRetry }: { busy: boolean; onRetry: () => void }) => (
  <div className="flex flex-col gap-3 rounded-lg bg-accent p-4 text-accent-foreground">
    <p className="text-sm leading-[21px] font-semibold">Steam nie pokazuje nam Twoich gier</p>
    <p className="text-sm leading-[21px]">
      W{" "}
      <a href="https://steamcommunity.com/my/edit/settings" target="_blank" rel="noreferrer" className="font-semibold underline">
        ustawieniach prywatności Steam
      </a>{" "}
      ustaw „Mój profil” i „Szczegóły gry” na „Publiczne”, a potem sprawdź ponownie.
    </p>
    <div>
      <Button variant="outline" size="sm" disabled={busy} onClick={onRetry}>
        Sprawdź ponownie
      </Button>
    </div>
  </div>
);
