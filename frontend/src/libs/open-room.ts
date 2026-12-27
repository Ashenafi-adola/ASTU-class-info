import { redirect } from "next/navigation";

/** Makes `id` the selected class and reloads, so every part of the page shows it. */
export function openRoom(id?: string) {
    if (id) sessionStorage.setItem("room", id);
    else sessionStorage.removeItem("room");
    redirect("/dashboard");
}
