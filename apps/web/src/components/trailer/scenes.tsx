import { Avatar, CountUp, GameCover, ScoreBadge } from "@playdary/design-system";
import type { CSSProperties, ReactNode } from "react";

const delay = (ms: number): CSSProperties => ({ "--delay": `${ms}ms` }) as CSSProperties;

const headline = "font-display font-extrabold leading-[1.02] tracking-tight";

function Center({ children }: { children: ReactNode }) {
  return <div className="flex h-full flex-col items-center justify-center gap-6 px-6 text-center">{children}</div>;
}

export function IntroScene() {
  return (
    <Center>
      <h1 className={`trailer-in ${headline} text-[clamp(72px,18vw,260px)]`}>Gry.</h1>
    </Center>
  );
}

export function QuestionScene() {
  return (
    <Center>
      <p className={`trailer-in ${headline} text-[clamp(36px,7vw,104px)] text-muted-foreground`}>Wychodzą setki.</p>
      <p className={`trailer-in ${headline} text-[clamp(36px,7vw,104px)]`} style={delay(1100)}>
        Które są dla <span className="text-primary">ciebie</span>?
      </p>
    </Center>
  );
}

export function RatingScene() {
  return (
    <Center>
      <div className="trailer-pop grid size-[clamp(180px,32vw,420px)] place-items-center rounded-full bg-success text-success-foreground">
        <CountUp to={87} duration={1600} className="font-display text-[clamp(90px,17vw,230px)] font-extrabold tabular-nums" />
      </div>
      <p className={`trailer-in ${headline} text-[clamp(32px,6vw,84px)]`} style={delay(900)}>
        Oceniaj. Zapamiętaj.
      </p>
    </Center>
  );
}

export function ReleaseScene() {
  return (
    <Center>
      <p className="trailer-in text-[clamp(16px,2vw,24px)] font-medium tracking-widest text-muted-foreground uppercase">Premiera za</p>
      <p className={`trailer-pop ${headline} text-[clamp(90px,20vw,300px)]`} style={delay(300)}>
        <CountUp to={12} duration={1400} /> <span className="text-primary">dni</span>
      </p>
      <p className={`trailer-in ${headline} text-[clamp(32px,6vw,84px)]`} style={delay(1000)}>
        Żadnej premiery nie przegapisz.
      </p>
    </Center>
  );
}

const FRIENDS = ["Ola", "Kuba", "Marta", "Filip", "Zuza"];

export function FriendsScene() {
  return (
    <Center>
      <div className="flex -space-x-5">
        {FRIENDS.map((name, index) => (
          <div key={name} className="trailer-pop rounded-full ring-4 ring-background" style={delay(index * 160)}>
            <Avatar name={name} size="lg" />
          </div>
        ))}
      </div>
      <p className={`trailer-in ${headline} text-[clamp(32px,6vw,84px)]`} style={delay(900)}>
        Zobacz, w co grają znajomi.
      </p>
    </Center>
  );
}

export function AssistantScene() {
  return (
    <Center>
      <div className="trailer-pop w-full max-w-2xl rounded-xl border border-border bg-card p-8 text-left shadow-pop">
        <p className="text-sm font-medium tracking-widest text-muted-foreground uppercase">Ty</p>
        <p className="trailer-type mt-2 text-[clamp(20px,3vw,36px)] font-semibold" style={delay(500)}>
          Coś jak Hades, ale spokojniejsze.
        </p>
        <div className="trailer-in mt-8 flex gap-4" style={delay(2100)}>
          <div className="w-40 shrink-0 overflow-hidden rounded-lg">
            <GameCover title="Dead Cells" cover={null} />
          </div>
          <div>
            <p className="font-display text-xl font-bold">Dead Cells</p>
            <p className="mt-1 text-muted-foreground">Podobny rytm walki, więcej swobody.</p>
          </div>
        </div>
      </div>
      <p className={`trailer-in ${headline} text-[clamp(32px,6vw,84px)]`} style={delay(2700)}>
        Zapytaj. Dostaniesz grę.
      </p>
    </Center>
  );
}

const tile = "trailer-pop relative overflow-hidden rounded-xl border border-border bg-card p-6 text-left";

export function BentoScene() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 px-6">
      <div className="grid w-full max-w-6xl grid-cols-2 gap-4 md:grid-cols-4 md:auto-rows-fr md:grid-rows-3" style={{ height: "62vh" }}>
        <div className={`${tile} col-span-2 row-span-2 flex flex-col justify-between`} style={delay(0)}>
          <p className="text-sm font-medium tracking-widest text-muted-foreground uppercase">Oceny</p>
          <div className="flex items-end gap-4">
            <ScoreBadge value={91} />
            <ScoreBadge value={74} />
            <ScoreBadge value={42} />
          </div>
          <p className={`${headline} text-[clamp(24px,3.4vw,48px)]`}>Twoja półka, twoje oceny.</p>
        </div>
        <div className={`${tile} flex flex-col justify-between bg-primary text-primary-foreground`} style={delay(150)}>
          <p className="text-sm font-medium tracking-widest uppercase opacity-70">Premiery</p>
          <p className={`${headline} text-[clamp(40px,6vw,88px)]`}>12 dni</p>
        </div>
        <div className={`${tile} flex flex-col justify-between gap-2 p-5`} style={delay(300)}>
          <p className="text-sm font-medium tracking-widest text-muted-foreground uppercase">Znajomi</p>
          <div className="flex -space-x-3">
            {FRIENDS.slice(0, 3).map((name) => (
              <div key={name} className="rounded-full ring-2 ring-card"><Avatar name={name} /></div>
            ))}
          </div>
          <p className={`${headline} text-[clamp(16px,1.6vw,22px)]`}>Aktywność znajomych.</p>
        </div>
        <div className={`${tile} col-span-2 flex flex-col justify-between`} style={delay(450)}>
          <p className="text-sm font-medium tracking-widest text-muted-foreground uppercase">Asystent</p>
          <p className={`${headline} text-[clamp(22px,3vw,40px)]`}>Opisz klimat. Dostaniesz tytuły.</p>
        </div>
        <div className={`${tile} bg-highlight text-highlight-foreground`} style={delay(600)}>
          <p className="text-sm font-medium tracking-widest uppercase opacity-70">Listy</p>
          <p className={`${headline} mt-6 text-[clamp(20px,2.4vw,34px)]`}>Gram. Chcę. Skończone.</p>
        </div>
        <div className={`${tile} flex flex-col justify-between`} style={delay(750)}>
          <p className="text-sm font-medium tracking-widest text-muted-foreground uppercase">Dopasowanie</p>
          <p className={`${headline} text-[clamp(40px,6vw,88px)] text-success`}>
            <CountUp to={94} duration={1500} />%
          </p>
        </div>
        <div className={`${tile} col-span-2 flex flex-col justify-between`} style={delay(900)}>
          <p className="text-sm font-medium tracking-widest text-muted-foreground uppercase">Szukaj</p>
          <p className={`${headline} text-[clamp(22px,3vw,40px)]`}>Gatunki, platformy, oceny. Jedno wyszukiwanie.</p>
        </div>
      </div>
      <div className="trailer-in text-center" style={delay(1700)}>
        <p className={`${headline} text-[clamp(44px,8vw,120px)]`}>Playdary.</p>
        <p className="mt-2 text-[clamp(16px,2vw,26px)] text-muted-foreground">Twój dziennik gier.</p>
      </div>
    </div>
  );
}
