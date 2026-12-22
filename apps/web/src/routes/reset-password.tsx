import { Button, TextField, showToast } from "@playdary/design-system";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { finishRecovery, isRecovering } from "../lib/auth-callback";
import { authErrorText } from "../lib/auth-errors";
import { useDocumentTitle } from "../lib/document-title";
import { supabase } from "../lib/supabase";

export const Route = createFileRoute("/reset-password")({
  beforeLoad: () => {
    if (!isRecovering()) throw redirect({ to: "/" });
  },
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useDocumentTitle("Nowe hasło");

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(authErrorText(error));
    finishRecovery();
    showToast("Hasło zmienione.", "success");
    await navigate({ to: "/" });
  };

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-4">
      <form onSubmit={save} className="flex w-full max-w-md flex-col gap-5 rounded-lg bg-card p-8">
        <h1 className="font-display text-3xl leading-9 font-extrabold tracking-tight">Ustaw nowe hasło</h1>
        <TextField label="Nowe hasło" type="password" name="password" autoComplete="new-password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
        <Button type="submit" size="lg" disabled={busy}>
          Zapisz hasło
        </Button>
      </form>
    </main>
  );
}
