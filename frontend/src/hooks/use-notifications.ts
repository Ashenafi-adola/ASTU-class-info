"use client";

import { useQuery } from "@/hooks/use-query";
import { listNotifications } from "@/libs/api";

export function useNotifications() {
    const { data, error } = useQuery("notifications", listNotifications, { staleMs: 5_000 });
    return { notes: data?.results ?? [], error };
}
