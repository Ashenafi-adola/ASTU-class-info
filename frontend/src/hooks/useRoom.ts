"use client";
import { useEffect, useState } from "react";
import { listClasses } from "@/services/classes";
import type { Classroom } from "@/types";

export const pick = (list: Classroom[]) =>
  list.find((c) => c.id === sessionStorage.getItem("room")) ?? list[0];

export function useRoom() {
  const [room, setRoom] = useState<Classroom>();
  useEffect(() => { listClasses().then((p) => setRoom(pick(p.results))).catch(console.error); }, []);
  return room;
}
