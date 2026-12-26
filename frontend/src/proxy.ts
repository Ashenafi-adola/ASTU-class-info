import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIES, ACCESS_MAX_AGE, cookieOptions, REFRESH_COOKIES, REFRESH_MAX_AGE } from "@/libs/auth/cookies";
import { accessNeedsRefresh, refreshToken, TokenRefreshError } from "@/libs/auth/tokens";
import { buildCsp, newNonce } from "@/libs/security";

const PUBLIC_PAGES = ["/", "/register", "/verify-email", "/reset-password"];

/**
 * Runs before every page request: sends signed-out visitors to the login page,
 * adds a CSP nonce and refreshes an expiring session cookie.
 */
export async function proxy(request: NextRequest) {
    const nonce = newNonce();
    const csp = buildCsp(nonce);
    const isPublic = PUBLIC_PAGES.includes(request.nextUrl.pathname);
    const toLogin = () => NextResponse.redirect(new URL("/", request.url));

    // Called after any cookie changes so the page render sees the fresh cookies.
    const forward = () => {
        const headers = new Headers(request.headers);
        headers.set("x-nonce", nonce);
        headers.set("content-security-policy", csp);
        const response = NextResponse.next({ request: { headers } });
        response.headers.set("Content-Security-Policy", csp);
        return response;
    };

    const access = request.cookies.get(ACCESS_COOKIES)?.value;
    const refresh = request.cookies.get(REFRESH_COOKIES)?.value;
    if (!refresh) return isPublic ? forward() : toLogin();
    if (!accessNeedsRefresh(access)) return forward();

    try {
        const tokens = await refreshToken(refresh);
        request.cookies.set(ACCESS_COOKIES, tokens.access);
        request.cookies.set(REFRESH_COOKIES, tokens.refresh);
        const response = forward();
        response.cookies.set(ACCESS_COOKIES, tokens.access, cookieOptions(ACCESS_MAX_AGE));
        response.cookies.set(REFRESH_COOKIES, tokens.refresh, cookieOptions(REFRESH_MAX_AGE));
        return response;
    } catch (error) {
        if (error instanceof TokenRefreshError && (error.status === 401 || error.status === 403)) {
            request.cookies.delete(ACCESS_COOKIES);
            request.cookies.delete(REFRESH_COOKIES);
            const response = isPublic ? forward() : toLogin();
            response.cookies.set(ACCESS_COOKIES, "", cookieOptions(0));
            response.cookies.set(REFRESH_COOKIES, "", cookieOptions(0));
            return response;
        }
        return forward();
    }
}

export const config = {
    matcher: [
        {
            source: "/((?!api|_next/static|_next/image|favicon.ico).*)",
            missing: [
                { type: "header", key: "next-router-prefetch" },
                { type: "header", key: "purpose", value: "prefetch" },
            ],
        },
    ],
};
