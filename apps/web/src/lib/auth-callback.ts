const params = new URLSearchParams([...new URLSearchParams(location.search), ...new URLSearchParams(location.hash.slice(1))]);

const readError = () => {
  if (!params.has("error") && !params.has("error_code")) return null;
  if (params.get("error_code") === "otp_expired") return "Link wygasł lub został już użyty.";
  if (params.get("error") === "access_denied") return "Logowanie zostało anulowane.";
  return "Logowanie nie powiodło się. Spróbuj ponownie.";
};

let error = readError();
let recovering = params.get("type") === "recovery";

if (error) history.replaceState(history.state, "", location.pathname);

export const takeCallbackError = () => {
  const taken = error;
  error = null;
  return taken;
};

export const isRecovering = () => recovering;
export const finishRecovery = () => {
  recovering = false;
};
