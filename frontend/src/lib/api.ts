export const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type Page<T> = { count: number; results: T[] };
export type Classroom = { id: string; name: string; section: string; academic_year: string;
  semester: number; status: string; my_role: "student" | "representative" | "lecturer" };

export const token = () => sessionStorage.getItem("access") ?? "";

function message(data: unknown): string {
  if (typeof data === "string") return data;
  if (data && typeof data === "object") return Object.values(data).flat().map(message).join(" ");
  return "Request failed.";
}

async function refresh(): Promise<boolean> {
  const value = sessionStorage.getItem("refresh");
  if (!value) return false;
  const res = await fetch(`${API}/api/accounts/refresh/`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh: value }),
  });
  if (res.ok) sessionStorage.setItem("access", (await res.json()).access);
  return res.ok;
}

export async function api<T>(path: string, body?: unknown, method?: string, retried = false): Promise<T> {
  const headers: Record<string, string> = {};
  if (token()) headers.Authorization = `Bearer ${token()}`;
  const file = body instanceof FormData;
  if (body && !file) headers["Content-Type"] = "application/json";
  const res = await fetch(`${API}/api/${path}`, {
    method: method ?? (body ? "POST" : "GET"), headers,
    body: file ? body : body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401 && !retried && (await refresh())) return api<T>(path, body, method, true);
  if (res.status === 401) location.assign("/");
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error(message(data));
  return data as T;
}
