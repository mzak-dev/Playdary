const MESSAGES: Record<string, string> = {
  invalid_credentials: "Nieprawidłowy e-mail lub hasło.",
  user_already_exists: "Konto z tym adresem e-mail już istnieje.",
  email_exists: "Ten adres e-mail jest już używany.",
  weak_password: "Hasło jest za słabe. Użyj co najmniej 6 znaków.",
  same_password: "Nowe hasło musi różnić się od obecnego.",
  email_not_confirmed: "Potwierdź najpierw adres e-mail. Link jest w wiadomości od nas.",
  email_address_invalid: "Podaj poprawny adres e-mail.",
  validation_failed: "Podaj poprawny adres e-mail.",
  over_request_rate_limit: "Za dużo prób. Spróbuj ponownie za chwilę.",
  over_email_send_rate_limit: "Za dużo prób. Spróbuj ponownie za chwilę.",
  "23505": "Ta nazwa użytkownika jest już zajęta.",
  "23514": "Nazwa użytkownika musi mieć od 3 do 32 znaków.",
};

export const authErrorText = (error: unknown, fallback = "Coś poszło nie tak. Spróbuj ponownie.") => {
  const { code, name, message } = error as { code?: string; name?: string; message?: string };
  if (name === "AuthRetryableFetchError" || message?.includes("Failed to fetch")) return "Brak połączenia. Spróbuj ponownie.";
  return MESSAGES[code ?? ""] ?? fallback;
};
