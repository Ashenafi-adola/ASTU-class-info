"use client";

import { useQuery } from "@/hooks/use-query";
import { listClassReports, listReportQueue, listUnrepresented } from "@/libs/api";

const FRESH = { staleMs: 5_000 };

export function useClassReports(room?: string) {
    return useQuery(`reports:class:${room}`, () => listClassReports(room!), { ...FRESH, enabled: !!room });
}

export function useAdminReports() {
    const open = useQuery("reports:open", () => listReportQueue(), FRESH);
    const closed = useQuery("reports:restorable", () => listReportQueue(true), FRESH);
    const classes = useQuery("reports:unrepresented", listUnrepresented, FRESH);
    return { open, closed, classes };
}
