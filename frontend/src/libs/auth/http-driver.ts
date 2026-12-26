import { apiBaseUrl } from "../api-url";
import { headers } from "next/headers";
import { clientIpHeaders } from "../client-ip";
import { AuthDriver, AuthTokens, AuthUser, LoginInfo, Session } from "./types";
import { AuthApiError, type UserRegistrationData } from "../types";


const API_URL = apiBaseUrl();

const AUTH = `${API_URL}/accounts`;

export const httpDriver: AuthDriver = {
    async login(input: LoginInfo): Promise<Session> {
        const tokens = await post<AuthTokens>("/login/", input);
        const user = await httpDriver.me(tokens.access);
        return { ...tokens, user }
    },

    async me(access: string): Promise<AuthUser> {
        const forwarded = await getForwardedHeaders();
        const res = await fetch(`${AUTH}/me/`, {
            headers: {
                Authorization: `Bearer ${access}`,
                ...forwarded,
            },
            cache: "no-cache",
            signal: AbortSignal.timeout(10000),
        });

        if (res.ok) return (await res.json())

        let body: Record<string, unknown>;
        try {
            body = (await res.json()) as Record<string, unknown>;
        } catch {
            body = { detail: `Request failed with ${res.status}`}
        }
        throw new AuthApiError(res.status, body)
    },

    async logout(access: string, refresh: string): Promise<void> {
        const forwarded = await getForwardedHeaders();
        await fetch(`${AUTH}/logout/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${access}`,
                ...forwarded,
            },
            body: JSON.stringify({ refresh: refresh }),
            cache: "no-cache",
            signal: AbortSignal.timeout(10000)
        })
    },
    async register(input: UserRegistrationData): Promise<AuthUser> {
        const user = await post<AuthUser>("/register/", input);
        return user;
    }
}


async function post<T>(path:string, body: unknown): Promise<T> {
    const forwarded = await getForwardedHeaders();
    const res = await fetch(`${AUTH}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...forwarded},
        body: JSON.stringify(body),
        cache: "no-store",
        signal: AbortSignal.timeout(10000)
    })

    if (res.ok) return (await res.json()) as T;
    let body_: Record<string, unknown>;
    try {
        body_ = (await res.json()) as Record<string, unknown>;
    } catch {
        body_ = { detail: `Request failed with ${res.status}` };
    }
    throw new AuthApiError(res.status, body_)
}


async function getForwardedHeaders(): Promise<Record<string, string>> {
    try {
        return clientIpHeaders(await headers());
    } catch {
        return {}; // outside a Next.js request
    }
}
