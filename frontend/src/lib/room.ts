"use client";
import { useEffect, useState } from "react";
import { api, Classroom, Page } from "./api";

export const pick = (list: Classroom[]) =>
  list.find((c) => c.id === sessionStorage.getItem("room")) ?? list[0];

export function useRoom() {
  const [room, setRoom] = useState<Classroom>();
  useEffect(() => {
    api<Page<Classroom>>("classes/").then((p) => setRoom(pick(p.results))).catch(console.error);
  }, []);
  return room;
}

export const menu = (room?: Classroom) => {
  const home = { href: "/dashboard", label: "Overview" };
  const last = { href: "/notifications", label: "Notifications" };
  if (!room) return [home, last];
  const view = `/classes/${room.id}`;
  const chat = { href: `${view}/discussion`, label: "Discussions" };
  if (room.my_role === "representative") return [home, { href: view, label: "My class" },
    { href: "/manage/members", label: "Class roster" },
    { href: "/manage/courses", label: "Courses & invites" },
    { href: "/publish", label: "Publish" }, chat, last];
  if (room.my_role === "lecturer") return [home, { href: view, label: "My course" },
    { href: "/publish", label: "Publish" }, last];
  return [home, { href: view, label: "My class" }, chat, last];
};
