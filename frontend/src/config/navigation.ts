import { Bell, BookOpen, CirclePlus, CircleUserRound, Search, Flag, Shield, LayoutGrid, MessageCircle, Send, UserCog, Users } from "lucide-react";
import type { Classroom, Role } from "@/libs/types";

export const ROLE_LABEL: Record<Role, string> =
  { student: "Student", representative: "Class representative", lecturer: "Lecturer" };

// One place to change what each role sees.
export function menu(room?: Classroom, staff = false) {
  const home = { href: "/dashboard", label: "Overview", Icon: LayoutGrid };
  const last = { href: "/notifications", label: "Notifications", Icon: Bell };
  const join = { href: "/classes", label: "Join or create", Icon: CirclePlus };
  const extra = staff ? [{ href: "/system", label: "Administration", Icon: Shield }, join] : [join];
  const profile = { href: "/profile", label: "Profile", Icon: CircleUserRound };
  extra.push(profile);
  if (!room) return [home, ...extra, last];
  extra.unshift({ href: "/search", label: "Search", Icon: Search });
  const view = `/classes/${room.id}`;
  const mine = { href: view, label: "My class", Icon: Users };
  const chat = { href: `${view}/discussion`, label: "Discussions", Icon: MessageCircle };
  const publish = { href: "/publish", label: "Publish", Icon: Send };
  if (room.my_role === "representative") return [home, mine,
    { href: "/manage/members", label: "Class roster", Icon: UserCog },
    { href: "/manage/courses", label: "Courses & invites", Icon: BookOpen },
    { href: "/manage/reports", label: "Reports", Icon: Flag },
    publish, chat, ...extra, last];
  if (room.my_role === "lecturer")
    return [home, { ...mine, label: "My course", Icon: BookOpen }, publish, ...extra, last];
  return [home, mine, chat, ...extra, last];
}
