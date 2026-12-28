/** Builds the Content-Security-Policy for one response. Edge-safe: no Node-only APIs. */

const isDev = process.env.NODE_ENV === "development";

function originOf(url: string | undefined): string | null {
    if (!url) return null;
    try {
        return new URL(url).origin;
    } catch {
        return null;
    }
}

export function buildCsp(nonce: string): string {
    const api = originOf(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000");
    // The chat WebSocket and file uploads go from the browser to Django directly.
    const socket = api?.replace(/^http/, "ws") ?? "";

    const directives: Record<string, string> = {
        "default-src": "'self'",
        "script-src": `'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
        "style-src": "'self' 'unsafe-inline' https://fonts.googleapis.com",
        "img-src": `'self' blob: data: ${api ?? ""} https://api.cloudinary.com https://res.cloudinary.com`,
        "font-src": "'self' https://fonts.gstatic.com",
        "connect-src": `'self' ${api ?? ""} ${socket}${isDev ? " ws:" : ""}`.trim(),
        "object-src": "'none'",
        "base-uri": "'self'",
        "form-action": "'self'",
        "frame-ancestors": "'none'",
    };

    return Object.entries(directives)
        .map(([name, value]) => `${name} ${value}`)
        .join("; ");
}

export function newNonce(): string {
    return btoa(crypto.randomUUID());
}
