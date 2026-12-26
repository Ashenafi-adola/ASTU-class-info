import { ACCESS_COOKIES, ACCESS_MAX_AGE, cookieOptions, REFRESH_COOKIES, REFRESH_MAX_AGE } from "./cookies";
import { NextResponse } from "next/server";
import { AuthTokens, AuthUser } from "./types";
import { cookies } from "next/headers";
import { httpDriver } from "./http-driver";
import { cache } from "react";

export { ACCESS_COOKIES, REFRESH_COOKIES };

export function setSessionCookies(res: NextResponse, tokens: AuthTokens): void {
    res.cookies.set(ACCESS_COOKIES, tokens.access, cookieOptions(ACCESS_MAX_AGE));
    res.cookies.set(REFRESH_COOKIES, tokens.refresh, cookieOptions(REFRESH_MAX_AGE));
}


export function clearSessionCookies(res: NextResponse): void {
    res.cookies.set(ACCESS_COOKIES, "", cookieOptions(0));
    res.cookies.set(REFRESH_COOKIES, "", cookieOptions(0));
}

export async function readSession(): Promise<{access?: string, refresh?: string}> {
    const jar = await cookies();
    return {
        access: jar.get(ACCESS_COOKIES)?.value,
        refresh: jar.get(REFRESH_COOKIES)?.value,
    }
}

export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
    const {access} = await readSession();
    if (!access) return null;
    return httpDriver.me(access).catch(()=>null);
})