import { Button, CoverWall, SegmentedControl, Skeleton, type Game } from "@playdary/design-system";
import { Pause, Play } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { OFFLINE_SHOWCASE, useLoginShowcase } from "../../lib/login-showcase";
import { AssistantDemo } from "./assistant-demo";
import { FriendsDemo } from "./friends-demo";
import { RatingsDemo } from "./ratings-demo";
import { ReleasesDemo } from "./releases-demo";
import type { Scores } from "./scores";

const BENEFITS = {
  Premiery: "Obserwuj gry, na które czekasz, i odliczaj do premiery co do sekundy.",
  Oceny: "Oceniaj gry w skali do 10 i układaj je na listach: gram, chcę zagrać, ukończone, porzucone.",
  Znajomi: "Zaproś znajomych i sprawdź, z kim masz najbardziej podobny gust.",
  AI: "Pytaj zwykłymi zdaniami, a asystent przeszuka bazę gier i Twoje listy.",
} as const;

type Benefit = keyof typeof BENEFITS;

const EMPTY_WALL: Game[] = [];

export function LoginStage({ children, onSignUp }: { children: ReactNode; onSignUp?: () => void }) {
  const { data, isError } = useLoginShowcase();
  const showcase = data ?? (isError ? OFFLINE_SHOWCASE : undefined);
  const tabs = (Object.keys(BENEFITS) as Benefit[]).filter((tab) => tab !== "Premiery" || showcase?.upcoming.length !== 0);

  const [tab, setTab] = useState<Benefit>("Premiery");
  const [upcoming, setUpcoming] = useState<Game>();
  const [released, setReleased] = useState<Game>();
  const [scores, setScores] = useState<Scores>({});
  const [paused, setPaused] = useState(false);
  const demo = useRef<HTMLElement>(null);
  const active = tabs.includes(tab) ? tab : tabs[0]!;

  const show = (game: Game) => {
    const isUpcoming = game.releaseDate! > Date.now();
    (isUpcoming ? setUpcoming : setReleased)(game);
    setTab(isUpcoming ? "Premiery" : "Oceny");
    demo.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  const score = (gameId: number, value: number) => setScores((current) => ({ ...current, [gameId]: value }));

  return (
    <main className="relative isolate min-h-dvh">
      <CoverWall games={showcase?.wall ?? EMPTY_WALL} paused={paused} onPick={show} className="fixed inset-x-0 top-0 -z-20 h-lvh" />
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh bg-[linear-gradient(to_bottom,var(--background),transparent_45%)] lg:bg-[radial-gradient(90%_80%_at_12%_12%,var(--background)_25%,transparent)]" />

      <div className="pointer-events-none mx-auto grid min-h-dvh max-w-[1240px] content-center gap-x-16 gap-y-8 px-4 py-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[auto_auto] lg:py-10">
        <header className="flex flex-col gap-4 lg:col-start-1">
          <p className="font-display text-xl leading-7 font-extrabold tracking-tight">Playdary</p>
          <h1 className="max-w-[16ch] font-display text-[clamp(32px,8.5vw,40px)] leading-[1.08] font-extrabold tracking-tight text-balance xl:text-[52px]">Wszystkie Twoje gry w jednym dzienniku</h1>
        </header>

        <div className="pointer-events-auto w-full max-w-md self-center justify-self-center lg:col-start-2 lg:row-span-2 lg:row-start-1">{children}</div>

        <section ref={demo} aria-label="Co zyskujesz z kontem" className="pointer-events-auto flex min-w-0 scroll-my-4 flex-col gap-5 rounded-lg bg-card p-5 shadow-pop ring-1 ring-border sm:p-6 lg:col-start-1">
          <div className="flex flex-col items-start gap-4">
            <SegmentedControl label="Co zyskujesz z kontem" items={tabs} value={active} onChange={setTab} />
            <p className="text-[15px] leading-[22px]">{BENEFITS[active]}</p>
          </div>
          <div className="min-h-[260px] lg:min-h-[318px]">
            {!showcase && <Skeleton aria-hidden className="h-[260px] w-full rounded-md lg:h-[318px]" />}
            {showcase && active === "Premiery" && <ReleasesDemo games={showcase.upcoming} selected={upcoming} onSelect={setUpcoming} />}
            {showcase && active === "Oceny" && <RatingsDemo game={released ?? showcase.released[0]} scores={scores} onScore={score} />}
            {showcase && active === "Znajomi" && <FriendsDemo games={showcase.released} scores={scores} onScore={score} />}
            {showcase && active === "AI" && <AssistantDemo showcase={showcase} onOpen={show} />}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] leading-[18px] text-muted-foreground">
            <span>To przykład. Wybierz dowolną okładkę w tle, żeby zobaczyć ją tutaj.</span>
            {onSignUp && <Button variant="outline" size="sm" onClick={onSignUp}>Załóż konto</Button>}
          </div>
        </section>
      </div>

      <Button variant="secondary" size="sm" aria-label={paused ? "Wznów ruch tła" : "Zatrzymaj ruch tła"} title={paused ? "Wznów ruch tła" : "Zatrzymaj ruch tła"} onClick={() => setPaused(!paused)} className="absolute top-5 right-4 size-10 px-0 motion-reduce:hidden sm:right-8">
        {paused ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
      </Button>
    </main>
  );
}
