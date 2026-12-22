import { showToast } from "@playdary/design-system";
import { defaultParseSearch, redirect, type ParsedLocation } from "@tanstack/react-router";
import { isRecovering, takeCallbackError } from "./auth-callback";
import { supabase } from "./supabase";

const RETURN_KEY = "playdary:return-to";
const RETURN_TTL = 86_400_000;

export const APP_URL = `${window.location.origin}${import.meta.env.BASE_URL}`;

export const inAppPath = (value: unknown) => (typeof value === "string" && /^\/(?![/\\])/.test(value) && value !== "/" ? value : undefined);

export const toLocation = (path = "/") => {
  const url = new URL(path, window.location.origin);
  return { to: decodeURI(url.pathname), search: defaultParseSearch(url.search) } as { to: "/" };
};

export function rememberReturnPath(path: string | undefined) {
  try {
    if (path) localStorage.setItem(RETURN_KEY, JSON.stringify({ path, at: Date.now() }));
    else localStorage.removeItem(RETURN_KEY);
  } catch {
    return;
  }
}

const takeReturnPath = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(RETURN_KEY) ?? "null") as { path?: unknown; at?: number } | null;
    localStorage.removeItem(RETURN_KEY);
    return stored?.at && Date.now() - stored.at < RETURN_TTL ? inAppPath(stored.path) : undefined;
  } catch {
    return undefined;
  }
};

export async function requireSession({ pathname, searchStr }: ParsedLocation) {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw redirect({ to: "/login", search: { redirect: inAppPath(`${pathname}${searchStr}`) } });
  if (isRecovering()) throw redirect({ to: "/reset-password" });
  const failure = takeCallbackError();
  if (failure) showToast(failure);
  const target = pathname === "/" && !searchStr ? takeReturnPath() : undefined;
  if (target) throw redirect(toLocation(target));
  return data.session;
}

let signingOut = false;
export const isSigningOut = () => signingOut;

export async function signOut() {
  signingOut = true;
  const { error } = await supabase.auth.signOut();
  signingOut = false;
  if (error) showToast("Nie udało się wylogować. Spróbuj ponownie.");
  return !error;
}
