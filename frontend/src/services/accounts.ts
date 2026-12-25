// backend/apps/accounts
import { api } from "@/libs/http";
import type { User } from "@/types";

export async function login(values: Record<string, string>) {
  const t = await api<{ access: string; refresh: string }>("accounts/login/", values);
  sessionStorage.setItem("access", t.access);
  sessionStorage.setItem("refresh", t.refresh);
}
export const register = (values: Record<string, string>) =>
  api<{ detail: string }>("accounts/register/", values);
export const getMe = () => api<User>("accounts/me/");
