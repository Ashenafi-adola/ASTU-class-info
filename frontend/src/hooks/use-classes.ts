"use client";

import { useQuery } from "@/hooks/use-query";
import { listClasses } from "@/libs/api";
import type { Classroom } from "@/libs/types";

/** The class chosen in the header switcher, or the first one. */
export const pickRoom = (list: Classroom[]) =>
    list.find((c) => c.id === sessionStorage.getItem("room")) ?? list[0];

export function useClasses(enabled = true) {
    const { data, error, loading } = useQuery("classes:mine", listClasses, { enabled });
    return { classes: data?.results ?? [], error, loading };
}

export function useRoom() {
    const { classes } = useClasses();
    return classes.length ? pickRoom(classes) : undefined;
}
