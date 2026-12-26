/** Cookie names and options. No Next.js server imports, so proxy.ts can use it too. */
const SECURE_COOKIES = process.env.NODE_ENV === "production";
const PREFIX = SECURE_COOKIES ? "__Host-" : "";

export const ACCESS_COOKIES = `${PREFIX}astu_class_info_access`;
export const REFRESH_COOKIES = `${PREFIX}astu_class_info_refresh`;

// Same lifetimes as SIMPLE_JWT in the Django settings.
export const ACCESS_MAX_AGE = 30 * 60;
export const REFRESH_MAX_AGE = 7 * 24 * 60 * 60;

export function cookieOptions(maxAge: number) {
    return { httpOnly: true, secure: SECURE_COOKIES, sameSite: "lax" as const, path: "/", maxAge };
}
