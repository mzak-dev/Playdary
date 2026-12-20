import { Button } from "@playdary/design-system";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AssistantScene, BentoScene, FriendsScene, IntroScene, QuestionScene, RatingScene, ReleaseScene } from "./scenes";
import "./trailer.css";

type Scene = { duration: number; view: ReactNode };

const SCENES: Scene[] = [
  { duration: 2400, view: <IntroScene /> },
  { duration: 3600, view: <QuestionScene /> },
  { duration: 3600, view: <RatingScene /> },
  { duration: 3600, view: <ReleaseScene /> },
  { duration: 3600, view: <FriendsScene /> },
  { duration: 5200, view: <AssistantScene /> },
  { duration: 9000, view: <BentoScene /> },
];

const TOTAL = SCENES.reduce((sum, scene) => sum + scene.duration, 0);
const EXIT_MS = 500;

export function Trailer() {
  const [run, setRun] = useState(0);
  const [index, setIndex] = useState(0);
  const last = index === SCENES.length - 1;

  useEffect(() => {
    if (last) return;
    const timer = setTimeout(() => setIndex((current) => current + 1), SCENES[index]!.duration);
    return () => clearTimeout(timer);
  }, [index, last, run]);

  const replay = () => {
    setIndex(0);
    setRun((current) => current + 1);
  };

  const scene = SCENES[index]!;
  const exitStyle = { "--out": `${scene.duration - EXIT_MS}ms` } as CSSProperties;

  return (
    <main className="trailer fixed inset-0 overflow-hidden bg-background text-foreground">
      <div className="trailer-glow pointer-events-none absolute left-1/2 top-1/2 size-[70vmax] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 opacity-60 blur-3xl" />
      <div key={`${run}-${index}`} className={last ? "relative h-full" : "trailer-out relative h-full"} style={exitStyle}>
        {scene.view}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-0.5 bg-border">
        <div key={run} className="trailer-progress h-full bg-primary" style={{ "--total": `${TOTAL}ms` } as CSSProperties} />
      </div>
      {last && (
        <div className="absolute right-6 bottom-6">
          <Button variant="secondary" onClick={replay}>Odtwórz ponownie</Button>
        </div>
      )}
    </main>
  );
}
