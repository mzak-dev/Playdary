import { GameTile, cn, type Game } from "@playdary/design-system";
import { useState } from "react";
import type { LoginShowcase } from "../../lib/login-showcase";

const QUESTIONS = [
  { ask: "Jakie gry mają najbliższą premierę?", answer: "Te premiery są najbliżej:", find: ({ upcoming }: LoginShowcase) => upcoming },
  { ask: "Polecisz coś z najwyższą oceną?", answer: "Gracze oceniają je najwyżej:", find: ({ released }: LoginShowcase) => released.filter((game) => game.score !== null) },
  { ask: "Pokaż gry RPG", answer: "Na początek trzy gry RPG:", find: ({ released }: LoginShowcase) => released.filter((game) => game.genres.includes("RPG")) },
];

export function AssistantDemo({ showcase, onOpen }: { showcase: LoginShowcase; onOpen: (game: Game) => void }) {
  const questions = QUESTIONS.map((question) => ({ ...question, games: question.find(showcase).slice(0, 3) })).filter((question) => question.games.length > 0);
  const [asked, setAsked] = useState(0);
  const current = questions[asked];
  if (!current) return null;

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="Przykładowe pytania" className="flex flex-wrap gap-2">
        {questions.map(({ ask }, i) => (
          <button
            key={ask}
            type="button"
            aria-pressed={i === asked}
            onClick={() => setAsked(i)}
            className={cn("rounded-full px-3.5 py-2 text-left text-[13px] leading-[18px] font-semibold transition-colors", i === asked ? "bg-accent text-foreground" : "bg-secondary text-muted-foreground hover:text-foreground")}
          >
            {ask}
          </button>
        ))}
      </div>
      <div key={asked} aria-live="polite" className="flex flex-col gap-1 animate-in fade-in slide-in-from-bottom-2 duration-300">
        <p className="text-[15px] leading-[22px] font-medium">{current.answer}</p>
        <div className="-mx-2 flex flex-col">
          {current.games.map((game, i) => <GameTile key={game.id} game={game} position={i + 1} onOpen={() => onOpen(game)} />)}
        </div>
      </div>
    </div>
  );
}
