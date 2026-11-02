// Browser-side helpers for calling our API with the saved login token.
export function getToken() {
  return typeof window === "undefined" ? null : localStorage.getItem("token");
}

export function getSavedUser(): { id: number; name: string; email: string; role: string } | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("user");
  return raw ? JSON.parse(raw) : null;
}

export function saveLogin(token: string, user: unknown) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
  document.cookie = `vk_token=${token}; path=/`;
}

export function clearLogin() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  document.cookie = "vk_token=; path=/; max-age=0";
}

export async function api(path: string, options: { method?: string; body?: unknown } = {}) {
  const res = await fetch(path, {
    method: options.method ?? "GET",
    headers: {
      "content-type": "application/json",
      ...(getToken() ? { authorization: `Bearer ${getToken()}` } : {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const data = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}
