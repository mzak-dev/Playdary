import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useDocumentTitle } from "../lib/document-title";

export const Route = createFileRoute("/privacy")({ component: Privacy });

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="flex flex-col gap-3">
    <h2 className="font-display text-xl leading-[26px] font-bold">{title}</h2>
    {children}
  </section>
);

const External = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="font-semibold underline">
    {children}
  </a>
);

const List = ({ items }: { items: ReactNode[] }) => (
  <ul className="flex list-disc flex-col gap-2 pl-5">
    {items.map((item, i) => (
      <li key={i}>{item}</li>
    ))}
  </ul>
);

function Privacy() {
  useDocumentTitle("Polityka prywatności");

  return (
    <main className="mx-auto flex w-full max-w-[720px] flex-col gap-8 px-4 py-12 text-[15px] leading-6 sm:px-8">
      <Link to="/" className="self-start text-sm font-semibold text-primary underline">
        Wróć do Playdary
      </Link>
      <div className="flex flex-col gap-3">
        <h1 className="font-display text-[clamp(30px,8vw,40px)] leading-[1.1] font-extrabold tracking-tight">Polityka prywatności</h1>
        <p className="text-muted-foreground">Obowiązuje od 22 grudnia 2026. Playdary prowadzi Mateusz Żak.</p>
      </div>
      <Section title="Jakie dane zapisujemy">
        <List
          items={[
            "Konto: adres e-mail, nazwa użytkownika, zaszyfrowane hasło albo identyfikator konta Google lub Discord, jeśli logujesz się w ten sposób.",
            "Twoja aktywność w Playdary: listy, oceny, obserwowane gry, znajomi i ustawienia.",
            "Steam, tylko jeśli połączysz konto: numer i nazwa konta, informacja, czy profil jest publiczny, uruchomiona gra oraz tytuły i czas gry z ostatnio granych gier.",
          ]}
        />
      </Section>
      <Section title="Jak działa połączenie ze Steam">
        <p>Logujesz się na stronie Steam, więc Playdary nie widzi Twojego hasła. Po połączeniu co minutę sprawdzamy, w co grasz, a czas gry pobieramy co najmniej raz dziennie, częściej w trakcie gry i gdy otwierasz swój profil.</p>
        <p>Uruchomioną grę widzą osoby, którym pozwala na to Twoje ustawienie prywatności. Możesz ją ukryć osobnym przełącznikiem. Czas gry widzisz tylko Ty.</p>
        <p>Rozłączenie konta w ustawieniach od razu usuwa numer konta Steam, status i czas gry. Gry dodane do list zostają.</p>
        <p>Playdary nie jest powiązane z Valve ani Steam i nie jest przez nie wspierane.</p>
      </Section>
      <Section title="Gdzie są dane i kto je przetwarza">
        <List
          items={[
            <>
              Baza i logowanie działają w <External href="https://supabase.com/privacy">Supabase</External>, w regionie Irlandia (Unia Europejska).
            </>,
            <>
              Stronę udostępnia <External href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement">GitHub Pages</External>.
            </>,
            "Okładki wczytują się z serwerów IGDB, zwiastuny z YouTube, a model wyszukiwarki z Hugging Face. Te serwisy widzą wtedy Twój adres IP.",
          ]}
        />
        <p>Nie sprzedajemy danych i nie używamy ich do reklam.</p>
      </Section>
      <Section title="Pamięć przeglądarki">
        <p>Playdary zapisuje w przeglądarce sesję logowania i ustawienia wyglądu. Nie używa plików cookie do śledzenia.</p>
      </Section>
      <Section title="Twoje prawa">
        <p>Możesz poprawić swoje dane w ustawieniach oraz poprosić o ich kopię albo usunięcie konta. Dane przechowujemy do czasu usunięcia konta. Możesz też złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych.</p>
        <p>
          Kontakt: <External href="https://github.com/mzak-dev">profil Mateusza Żaka w serwisie GitHub</External>.
        </p>
      </Section>
    </main>
  );
}
