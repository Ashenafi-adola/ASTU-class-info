"use client";

import { useQuery } from "@/hooks/use-query";
import { listAnnouncements, listCourses, listMembers, listResources } from "@/libs/api";

const FRESH = { staleMs: 5_000 };

export function useCourses(room?: string) {
    const { data, error } = useQuery(`courses:${room}`, () => listCourses(room!), { ...FRESH, enabled: !!room });
    return { courses: data ?? [], error };
}

export function useAnnouncements(room?: string) {
    const { data, error } = useQuery(`announcements:${room}`, () => listAnnouncements(room!), { ...FRESH, enabled: !!room });
    return { announcements: data?.results ?? [], error };
}

export function useResources(room?: string) {
    const { data, error } = useQuery(`resources:${room}`, () => listResources(room!), { ...FRESH, enabled: !!room });
    return { resources: data?.results ?? [], error };
}

export function useMembers(room?: string) {
    const { data, error } = useQuery(`members:${room}`, () => listMembers(room!), { ...FRESH, enabled: !!room });
    return { members: data ?? [], error };
}
