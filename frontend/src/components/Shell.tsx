"use client";
import { Bell, BookOpen, GraduationCap, LayoutGrid, LogOut, Menu, MessageCircle, Send, UserCog, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { api, Classroom, Page } from "@/lib/api";
import ThemeToggle from "./ThemeToggle";
import { menu, pick } from "@/lib/room";

const ICONS: Record<string, typeof Bell> = { Overview: LayoutGrid, "My class": Users,
  "My course": BookOpen, "Class roster": UserCog, "Courses & invites": BookOpen,
  Publish: Send, Discussions: MessageCircle, Notifications: Bell };

const AUTH = ["/", "/register", "/verify-email", "/reset-password"];
const Brand = () => (
  <div className="brand"><i><GraduationCap size={20} /></i>
    <span><b>Campus Class Info</b><small>ASTU Academic Portal</small></span></div>
);

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const auth = AUTH.includes(path);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [rooms, setRooms] = useState<Classroom[]>([]);
  const [room, setRoom] = useState<Classroom>();

  useEffect(() => {
    setOpen(false);
    if (auth) return;
    api<{ full_name: string }>("accounts/me/").then((u) => setName(u.full_name)).catch(() => {});
    api<Page<Classroom>>("classes/").then((p) => { setRooms(p.results); setRoom(pick(p.results)); }).catch(() => {});
  }, [path, auth]);

  if (auth) return (
    <div className="auth">
      <ThemeToggle />
      <aside className="art"><Brand />
        <div><h2>Your class,<br />connected.</h2>
          <p>Courses, class updates, materials, and conversations. All in one place.</p></div>
        <GraduationCap className="cap" size={150} strokeWidth={1} />
        <small>Adama Science and Technology University</small>
      </aside>
      <main><div><Brand />{children}</div></main>
    </div>
  );

  return (
    <div className="app">
      <nav className={open ? "side open" : "side"}>
        <Brand />
        {menu(room).map(({ href, label }) => { const Icon = ICONS[label]; return (
          <Link key={href} href={href} title={label} className={path === href ? "on" : ""}>
            <Icon size={18} /><span>{label}</span>
          </Link>
        ); })}
        <button className="out" onClick={() => { sessionStorage.clear(); location.assign("/"); }}>
          <LogOut size={18} /><span>Log out</span>
        </button>
      </nav>
      {open && <div className="shade" onClick={() => setOpen(false)} />}
      <div className="body">
        <header className="top">
          <button className="menu" aria-label="Menu" onClick={() => setOpen(true)}><Menu /></button>
          <b>{room?.my_role === "representative" ? "Class representative" :
              room?.my_role === "lecturer" ? "Lecturer" : "Student"} workspace</b>
          {rooms.length > 1 && (
            <select aria-label="Switch class" value={room?.id} onChange={(e) => {
              sessionStorage.setItem("room", e.target.value);
              location.assign("/dashboard");
            }}>
              {rooms.map((r) => <option key={r.id} value={r.id}>{r.name} {r.section}</option>)}
            </select>
          )}
          <span>{name}</span>
          <ThemeToggle />
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
