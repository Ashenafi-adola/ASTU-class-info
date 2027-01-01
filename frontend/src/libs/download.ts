import { notify } from "@/libs/dialog";
import { getFileUrl } from "./api";

/** Asks for a short-lived link (the server checks access) and opens it. */
export const downloadFile = (room: string, file: string) =>
    getFileUrl(room, file)
        .then((r) => window.location.assign(r.url))
        .catch((e: Error) => notify("Download failed", e.message));
