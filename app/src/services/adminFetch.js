import { getToken } from "./userStorage";

export const adminFetch = (url, options = {}) => {
  const target = new URL(url, window.location.href);
  if (target.origin !== "http://localhost:3005") {
    throw new Error("Destino de API administrativa inválido.");
  }
  const token = getToken();
  if (!token) throw new Error("Sessão administrativa expirada. Entre novamente.");
  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);
  return window.fetch(target, { ...options, headers });
};
