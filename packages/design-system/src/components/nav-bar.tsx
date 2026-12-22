import { Menu, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import logo from "../assets/logo.png";
import { cn } from "../lib/cn";
import type { Game } from "../types";
import { Avatar } from "./avatar";
import { GameCover } from "./game-cover";
import { Skeleton } from "./skeleton";
import { StaggeredMenu } from "./staggered-menu";
import { Switch } from "./switch";

type NavLink = { id: string; label: string; badge?: number };

type NavBarProps = {
  user: string;
  links: NavLink[];
  active: string;
  onNavigate: (id: string) => void;
  suggestions: Game[];
  onSearch: (query: string) => void;
  onPick: (id: number) => void;
  onSubmitSearch: (query: string) => void;
  locationKey: string;
  searching: boolean;
  searchFailed: boolean;
  serverEmbeddings: boolean;
  onServerEmbeddingsChange: (enabled: boolean) => void;
  onOpenProfile: () => void;
  onSignOut: () => void;
};

let lastShownIndex = -1;

function useSlidingIndex(target: number) {
  const [shown, setShown] = useState(lastShownIndex < 0 ? target : lastShownIndex);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(target));
    lastShownIndex = target;
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return shown;
}

function useHiddenOnScrollDown() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setHidden(y > last && y > 80);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return hidden;
}

export function NavBar({ user, links, active, onNavigate, suggestions, searching, searchFailed, onSearch, onPick, onSubmitSearch, locationKey, serverEmbeddings, onServerEmbeddingsChange, onOpenProfile, onSignOut }: NavBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const search = useRef<HTMLDivElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);
  const profileButton = useRef<HTMLButtonElement>(null);
  const mobileButton = useRef<HTMLButtonElement>(null);
  const hidden = useHiddenOnScrollDown() && !searchOpen;
  const activeIndex = links.findIndex((link) => link.id === active);
  const indicatorIndex = useSlidingIndex(activeIndex);

  useEffect(() => {
    if (searchOpen) input.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key !== "Escape" : menu.current?.contains(e.target as Node)) return;
      setMenuOpen(false);
      if (e instanceof KeyboardEvent) profileButton.current?.focus();
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menuOpen]);

  useEffect(() => setMobileOpen(false), [locationKey]);

  useEffect(() => {
    if (!searchOpen) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key !== "Escape" : search.current?.contains(e.target as Node)) return;
      closeSearch();
      if (e instanceof KeyboardEvent) searchButton.current?.focus();
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [searchOpen]);

  const closeSearch = () => {
    setSearchOpen(false);
    setQuery("");
    onSearch("");
  };

  const changeQuery = (value: string) => {
    setQuery(value);
    onSearch(value);
  };

  const submitSearch = () => {
    const submitted = query.trim();
    if (!submitted) return;
    closeSearch();
    setMobileOpen(false);
    onSubmitSearch(submitted);
  };

  const fromMobileMenu = (action: () => void) => () => {
    setMobileOpen(false);
    action();
  };

  return (
    <div className={cn("pointer-events-none sticky top-0 z-50 flex justify-center px-4 pt-3 transition duration-500 sm:px-8", hidden && "-translate-y-[90px] opacity-0")}>
      <nav aria-label="Główna" className="pointer-events-auto relative flex max-w-full items-center gap-2 rounded-full bg-[var(--nav-bg)] py-2 pr-2 pl-[18px] border border-[var(--nav-border)] shadow-pop backdrop-blur-[18px] backdrop-saturate-[1.6]">
        <div className="mr-4 flex items-center gap-2.5 font-display text-[15px] leading-none font-extrabold tracking-[0.06em] uppercase">
          <img src={logo} alt="Playdary" width={28} height={28} className="size-7" />
          <span aria-hidden className="hidden sm:inline">Playdary</span>
        </div>

        <div className={cn("relative hidden overflow-hidden rounded-full transition-[width,opacity] duration-[400ms] sm:grid", searchOpen ? "invisible w-0 opacity-0" : "w-[372px]")} style={{ gridTemplateColumns: `repeat(${links.length}, minmax(0, 1fr))` }}>
          <span
            aria-hidden
            className={cn("absolute inset-y-0 left-0 rounded-full bg-accent transition-transform duration-[450ms] ease-[cubic-bezier(0.3,1.25,0.5,1)]", activeIndex < 0 && "opacity-0")}
            style={{ width: `${100 / links.length}%`, transform: `translateX(${Math.max(0, indicatorIndex) * 100}%)` }}
          />
          {links.map((link) => (
            <button
              key={link.id}
              type="button"
              aria-current={link.id === active ? "page" : undefined}
              onClick={() => onNavigate(link.id)}
              className={cn("relative z-[1] h-10 px-3 text-sm font-semibold whitespace-nowrap transition-colors hover:text-foreground", link.id === active ? "text-foreground" : "text-muted-foreground")}
            >
              {link.label}
              {link.badge ? <span aria-label={`${link.badge} nowych`} className="ml-1.5 inline-grid min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] leading-5 font-bold text-primary-foreground">{link.badge}</span> : null}
            </button>
          ))}
        </div>

        <div ref={search} className="relative hidden sm:flex">
          <div className={cn("flex h-10 items-center overflow-hidden rounded-full transition-[width,background] duration-[450ms]", searchOpen ? "w-[min(320px,calc(100vw-190px))] bg-background focus-within:shadow-[inset_0_0_0_1.5px_var(--primary)]" : "w-10")}>
            <button ref={searchButton} type="button" aria-label="Szukaj gier" aria-expanded={searchOpen} onClick={() => setSearchOpen(true)} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-accent">
              <Search aria-hidden className="size-5" />
            </button>
            {searchOpen && (
              <>
                <input
                  ref={input}
                  value={query}
                  type="search"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  enterKeyHint="search"
                  placeholder="Szukaj gier…"
                  aria-label="Szukaj gier"
                  onChange={(e) => changeQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && submitSearch()}
                  className="h-10 min-w-0 flex-1 appearance-none bg-transparent px-1 text-base font-medium outline-none sm:text-sm [&::-webkit-search-cancel-button]:hidden placeholder:text-muted-foreground"
                />
                <button type="button" aria-label="Zamknij wyszukiwarkę" onClick={() => { closeSearch(); searchButton.current?.focus(); }} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-accent">
                  <X aria-hidden className="size-[18px]" />
                </button>
              </>
            )}
          </div>
          {searchOpen && query.trim().length > 1 && (
            <div aria-label="Podpowiedzi" className="absolute top-[calc(100%+16px)] left-0 w-[360px] max-w-[calc(100vw-48px)] rounded-md bg-popover p-1.5 text-popover-foreground shadow-pop ring-1 ring-border">
              {searching && !searchFailed && suggestions.length === 0 &&
                [0, 1, 2].map((i) => (
                  <div key={i} aria-hidden className="flex items-center gap-3 px-3 py-2">
                    <Skeleton className="h-[60px] w-[88px] shrink-0" />
                    <div className="flex flex-1 flex-col gap-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3.5 w-1/2" />
                    </div>
                  </div>
                ))}
              {searchFailed && <p role="alert" className="p-3 text-[13px] leading-[18px] font-medium text-destructive">Nie udało się wyszukać gier.</p>}
              {!searching && !searchFailed && suggestions.length === 0 && <p className="p-3 text-[13px] leading-[18px] text-muted-foreground">Brak gier pasujących do wyszukiwania.</p>}
              {suggestions.map((game) => (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => {
                    onPick(game.id);
                    closeSearch();
                  }}
                  className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left hover:bg-accent focus-visible:bg-accent"
                >
                  <GameCover thumb decorative title={game.title} cover={game.cover} />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-[15px] leading-[22px] font-semibold">{game.title}</span>
                    <span className="text-[13px] leading-[18px] text-muted-foreground">{game.genres.slice(0, 2).join(", ")}</span>
                  </span>
                </button>
              ))}
              <button type="button" onClick={submitSearch} className="mt-1 flex w-full items-center justify-between gap-3 rounded-[10px] border-t border-border px-3 py-2.5 text-left text-sm font-semibold text-primary hover:bg-accent">
                <span className="truncate">Pokaż wszystkie wyniki dla „{query.trim()}”</span>
                <kbd className="rounded-md bg-secondary px-2 py-0.5 font-sans text-[11px] leading-4 font-semibold text-muted-foreground">Enter</kbd>
              </button>
            </div>
          )}
        </div>

        <div ref={menu} onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setMenuOpen(false)} className="relative hidden sm:block">
          <button
            ref={profileButton}
            type="button"
            aria-label={`Profil: ${user}`}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded-full"
          >
            <Avatar name={user} />
          </button>
          {menuOpen && (
            <div className="absolute top-[calc(100%+16px)] right-0 w-max max-w-80 min-w-48 rounded-md bg-popover p-1.5 text-popover-foreground shadow-pop ring-1 ring-border">
              <p className="px-3 pt-2 pb-1 text-[13px] leading-[18px] wrap-anywhere text-muted-foreground">Zalogowano jako {user}</p>
              <div className="flex items-center justify-between gap-4 px-3 py-2.5">
                <span className="text-sm font-medium">Wyszukiwanie na serwerze</span>
                <Switch label="Wyszukiwanie na serwerze" checked={serverEmbeddings} onChange={onServerEmbeddingsChange} />
              </div>
              <button type="button" onClick={() => { setMenuOpen(false); onOpenProfile(); }} className="w-full rounded-[10px] px-3 py-2.5 text-left text-sm font-medium hover:bg-accent focus-visible:bg-accent">
                Profil
              </button>
              <button type="button" onClick={onSignOut} className="w-full rounded-[10px] px-3 py-2.5 text-left text-sm font-medium hover:bg-accent focus-visible:bg-accent">
                Wyloguj się
              </button>
            </div>
          )}
        </div>
        <button ref={mobileButton} type="button" aria-label="Menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)} className="ml-auto inline-flex h-10 items-center gap-2 rounded-full pr-2 pl-3 text-sm font-bold hover:bg-accent sm:hidden">
          Menu
          <Menu aria-hidden className="size-5" />
        </button>
      </nav>
      <StaggeredMenu
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        links={links}
        active={active}
        onNavigate={(id) => fromMobileMenu(() => onNavigate(id))()}
        returnFocus={() => mobileButton.current?.focus()}
        query={query}
        onQueryChange={changeQuery}
        onSubmitSearch={submitSearch}
        suggestions={suggestions}
        searching={searching}
        searchFailed={searchFailed}
        onPick={(id) => {
          setMobileOpen(false);
          closeSearch();
          onPick(id);
        }}
        shortcuts={[
          { label: "Profil", onClick: fromMobileMenu(onOpenProfile) },
          { label: "Wyloguj się", onClick: fromMobileMenu(onSignOut) },
        ]}
      />
    </div>
  );
}
