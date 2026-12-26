/**
 * The two things the browser sends to Django directly: the chat WebSocket, and file
 * uploads (hosts such as Vercel reject large request bodies). Both need the access
 * token in the browser, so it is fetched when needed and never stored.
 */
import { ApiError, extractApiError, parseJson, toFieldErrors } from "./api-core";
import { postAuth } from "./auth/submit";

const ORIGIN = new URL(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").origin;

export const socketUrl = (path: string) => `${ORIGIN.replace(/^http/, "ws")}${path}`;

export async function getAccessToken(): Promise<string> {
    const res = await postAuth<{ access: string }>("/api/auth/refresh", {});
    if (!res.ok) throw new ApiError(res.detail ?? "Please sign in again.", res.status);
    return res.data.access;
}

export async function upload<T>(path: string, body: FormData): Promise<T> {
    const res = await fetch(`${ORIGIN}/api${path}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${await getAccessToken()}` },
        body,
    });
    const data = await parseJson(res);
    if (!res.ok) throw new ApiError(extractApiError(data), res.status, toFieldErrors(data));
    return data as T;
}
