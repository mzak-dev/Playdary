export function Footer({ privacyHref }: { privacyHref: string }) {
  return (
    <footer className="mt-16 flex flex-col items-center gap-1 border-t border-border px-6 pt-8 pb-8 text-center max-sm:pb-[calc(96px+env(safe-area-inset-bottom))]">
      <p className="text-sm text-muted-foreground">© 2026 Mateusz Żak</p>
      <p className="text-xs text-muted-foreground">
        Dane o grach:{" "}
        <a href="https://www.igdb.com" target="_blank" rel="noreferrer" className="underline hover:text-foreground">
          IGDB
        </a>
        {" · "}
        <a href={privacyHref} className="underline hover:text-foreground">
          Polityka prywatności
        </a>
      </p>
    </footer>
  );
}
