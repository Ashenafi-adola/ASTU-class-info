
/** Makes `id` the selected class and reloads, so every part of the page shows it. */
export function openRoom(id?: string) {
    if (id) sessionStorage.setItem("room", id);
    else sessionStorage.removeItem("room");
    // A full reload is intended: it clears the previous page's state.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/dashboard");
}
