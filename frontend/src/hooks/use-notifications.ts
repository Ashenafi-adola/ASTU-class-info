"use client";

import { useQuery } from "@/hooks/use-query";
import { getTelegramStatus, listNotifications } from "@/libs/api";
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
