"use client";

import { useQuery } from "@/hooks/use-query";
import { countUnread, getTelegramStatus, listNotifications } from "@/libs/api";
import { invalidateQuery } from "@/libs/query-cache";
import { useEffect } from "react";

export function useNotifications() {
    const { data, error } = useQuery("notifications", listNotifications, { staleMs: 5_000 });
    return { notes: data?.results ?? [], error };
}

export function useTelegramStatus() {
    const { data, error } = useQuery("telegram", getTelegramStatus, { staleMs: 5_000 });

    // Linking happens in Telegram, so check again when the person comes back to this tab.
    useEffect(() => {
        const check = () => invalidateQuery("telegram");
        window.addEventListener("focus", check);
        return () => window.removeEventListener("focus", check);
    }, []);

    return { connected: data?.connected, error };
}

/** For the badges. Checks again every 30 seconds and when the tab is opened again. */
export function useUnreadCount(enabled: boolean) {
    const { data } = useQuery("notifications:unread", countUnread, { staleMs: 5_000, enabled });

    useEffect(() => {
        if (!enabled) return;
        const check = () => { if (!document.hidden) invalidateQuery("notifications:unread"); };
        const timer = setInterval(check, 30_000);
        window.addEventListener("focus", check);
        return () => { clearInterval(timer); window.removeEventListener("focus", check); };
    }, [enabled]);

    return data?.count ?? 0;
}
