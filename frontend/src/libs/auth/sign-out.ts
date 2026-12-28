import { redirect } from "next/navigation";
import { clearQueryCache } from "../query-cache";
import { postAuth } from "./submit";

/** Ends the session on the server, then reloads so nothing from this user stays in memory. */
export async function logout(): Promise<void> {
    await postAuth("/api/auth/logout", {});
    clearQueryCache();
    sessionStorage.clear();
    redirect("/");
}
