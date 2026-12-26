/**
 * Headers that tell Django who the visitor is (for rate limiting). Server only.
 * TRUST_PROXY_HEADERS must be true only where the host sets these headers itself.
 */
export function clientIpHeaders(incoming: Headers): Record<string, string> {
    const secret = process.env.PROXY_SECRET;
    if (!secret || process.env.TRUST_PROXY_HEADERS !== "true") return {};
    const ip = incoming.get("x-real-ip") ?? incoming.get("x-forwarded-for")?.split(",")[0].trim();
    return ip ? { "X-Client-IP": ip, "X-Proxy-Secret": secret } : {};
}
