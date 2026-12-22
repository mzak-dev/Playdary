import { cn } from "../lib/cn";
import { igdbImage } from "../lib/igdb-image";

const TONES = ["bg-cover-ember", "bg-cover-teal", "bg-cover-rose", "bg-cover-lime", "bg-cover-sky"];

const toneFor = (title: string) => {
  let hash = 0;
  for (const char of title) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  return TONES[hash % TONES.length];
};

const initials = (title: string) =>
  title
    .split(" ")
    .filter((word) => /^[\p{L}\d]/u.test(word))
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("");

type GameCoverProps = { title: string; cover: string | null; thumb?: boolean; decorative?: boolean; sizes?: string; className?: string };

export function GameCover({ title, cover, thumb = false, decorative = false, sizes = "(min-width: 640px) 300px, 90vw", className }: GameCoverProps) {
  const shape = thumb ? "h-[60px] w-[88px] shrink-0 rounded-md" : "aspect-[16/10] w-full";

  if (cover) {
    return (
      <img
        src={igdbImage(cover, thumb ? "t_cover_small" : "t_cover_big")}
        srcSet={thumb ? undefined : `${igdbImage(cover, "t_cover_big")} 264w, ${igdbImage(cover, "t_cover_big_2x")} 528w`}
        sizes={thumb ? undefined : sizes}
        alt={decorative ? "" : `Okładka: ${title}`}
        loading="lazy"
        className={cn(shape, "bg-secondary object-cover object-top", className)}
      />
    );
  }

  return (
    <div
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : `Okładka: ${title}`}
      aria-hidden={decorative || undefined}
      className={cn(shape, "flex overflow-hidden text-highlight-foreground", toneFor(title), thumb ? "items-center justify-center" : "items-end p-4", className)}
    >
      <span className={cn("font-display leading-none font-extrabold tracking-tight", thumb ? "text-lg" : "max-w-[12ch] text-[26px] break-words")}>
        {thumb ? initials(title) : title}
      </span>
    </div>
  );
}
