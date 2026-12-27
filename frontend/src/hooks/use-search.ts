"use client";

import { useQuery } from "@/hooks/use-query";
import { listAnnouncements, listResources, searchCourses, type Filters } from "@/libs/api";

export function useSearch(room: string | undefined, filters: Required<Filters>) {
    const { q, course, category } = filters;
    const options = { enabled: !!room, staleMs: 5_000 };
    const key = `${room}:${q}:${course}:${category}`;
    const courses = useQuery(`courses:${room}:search:${q}`, () => searchCourses(room!, q), options);
    const news = useQuery(`announcements:search:${key}`,
        () => listAnnouncements(room!, { q, course }), options);
    const files = useQuery(`resources:search:${key}`,
        () => listResources(room!, { q, course, category }), options);
    return { courses, news, files };
}
