import { clearQueryCache } from "../query-cache";
import { postAuth } from "./submit";

/** Ends the session on the server, then reloads so nothing from this user stays in memory. */
export async function logout(): Promise<void> {
    await postAuth("/api/auth/logout", {});
    clearQueryCache();
    sessionStorage.clear();
    // A full reload is intended: it clears the previous page's state.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
}
