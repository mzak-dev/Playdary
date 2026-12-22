import { Button, SegmentedControl, TextField } from "@playdary/design-system";
import { Link, createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useRef, useState, type FormEvent } from "react";
import { LoginStage } from "../components/login/login-stage";
import { APP_URL, inAppPath, rememberReturnPath, toLocation } from "../lib/auth";
import { takeCallbackError } from "../lib/auth-callback";
import { authErrorText } from "../lib/auth-errors";
import { useDocumentTitle } from "../lib/document-title";
import { supabase } from "../lib/supabase";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({ redirect: inAppPath(search.redirect) }),
  beforeLoad: async ({ search }) => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect(toLocation(search.redirect));
  },
  component: Login,
});

const MODES = ["Zaloguj się", "Załóż konto"] as const;
type Mode = (typeof MODES)[number];

let callbackError: string | null = null;
const readCallbackError = () => (callbackError ??= takeCallbackError());

function Login() {
  const navigate = useNavigate();
  const returnPath = Route.useSearch().redirect;
  const [mode, setMode] = useState<Mode>("Zaloguj się");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(readCallbackError);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const signingUp = mode === "Załóż konto";
  useDocumentTitle(mode);

  const clearMessages = () => {
    callbackError = null;
    setError(null);
    setNotice(null);
  };

  const signUp = async () => {
    const name = username.trim();
    if (name.length < 3) return setError("Nazwa użytkownika musi mieć od 3 do 32 znaków.");
    const taken = await supabase.rpc("username_taken", { name });
    if (taken.data === true) return setError("Ta nazwa użytkownika jest już zajęta.");

    rememberReturnPath(returnPath);
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { username: name }, emailRedirectTo: APP_URL } });
    if (error) return setError(authErrorText(error));
    if (data.session) return navigate(toLocation(returnPath));
    setNotice("Sprawdź skrzynkę i potwierdź adres e-mail, a potem się zaloguj.");
  };

  const signIn = async () => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return setError(authErrorText(error));
    rememberReturnPath(undefined);
    return navigate(toLocation(returnPath));
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    clearMessages();
  };

  const startSignUp = () => {
    switchMode("Załóż konto");
    form.current?.querySelector("input")?.focus();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    clearMessages();
    await (signingUp ? signUp() : signIn());
    setBusy(false);
  };

  const signInWith = async (provider: "google" | "discord") => {
    clearMessages();
    rememberReturnPath(returnPath);
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: APP_URL } });
    if (error) setError(authErrorText(error));
  };

  const resetPassword = async () => {
    clearMessages();
    if (!email.trim()) return setError("Wpisz swój adres e-mail, a wyślemy link do zmiany hasła.");
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: APP_URL });
    setBusy(false);
    if (error) return setError(authErrorText(error));
    setNotice("Jeśli konto z tym adresem istnieje, wysłaliśmy link do zmiany hasła.");
  };

  return (
    <LoginStage onSignUp={signingUp ? undefined : startSignUp}>
      <form ref={form} onSubmit={submit} className="flex w-full flex-col gap-5 rounded-lg bg-card p-6 shadow-pop ring-1 ring-border sm:p-8">
        <div className="self-start">
          <SegmentedControl label="Tryb" items={MODES} value={mode} onChange={switchMode} />
        </div>
        <TextField label="E-mail" type="email" name="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        {signingUp && (
          <TextField label="Nazwa użytkownika" name="nickname" autoComplete="nickname" required minLength={3} maxLength={32} value={username} onChange={(e) => setUsername(e.target.value)} />
        )}
        <TextField
          label="Hasło"
          type="password"
          name="password"
          autoComplete={signingUp ? "new-password" : "current-password"}
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
        {notice && <p role="status" className="text-sm font-medium text-success">{notice}</p>}
        <Button type="submit" size="lg" disabled={busy}>
          {signingUp ? "Załóż konto" : "Zaloguj się"}
        </Button>
        {!signingUp && (
          <Button variant="ghost" size="sm" className="self-center" disabled={busy} onClick={resetPassword}>
            Nie pamiętasz hasła?
          </Button>
        )}
        <div className="flex gap-3">
          <Button type="button" variant="outline" className="flex-1" onClick={() => signInWith("google")}>Google</Button>
          <Button type="button" variant="outline" className="flex-1" onClick={() => signInWith("discord")}>Discord</Button>
        </div>
        <Link to="/privacy" className="self-center text-[13px] leading-[18px] text-muted-foreground underline hover:text-foreground">
          Polityka prywatności
        </Link>
      </form>
    </LoginStage>
  );
}
