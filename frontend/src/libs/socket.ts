import { postAuth } from "./auth/submit";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export const socketUrl = (path: string) => `${new URL(API_URL).origin.replace(/^http/, "ws")}${path}`;

/**
 * The WebSocket talks to Django directly, so it needs the access token in the browser.
 * It is fetched per connection and never stored.
 */
export async function getSocketToken(): Promise<string> {
    const res = await postAuth<{ access: string }>("/api/auth/refresh", {});
    if (!res.ok) throw new Error(res.detail ?? "Sign in again to chat.");
    return res.data.access;
}
