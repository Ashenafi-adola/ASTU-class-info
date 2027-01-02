"use client";
import { plain } from "@/components/ui/styles";
import { Bell, GraduationCap, LogOut, Menu, PanelLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Badge from "@/components/ui/badge";
import { useUnreadCount } from "@/hooks/use-notifications";
import Art from "@/components/ui/art";
import ThemeToggle from "./theme-toggle";
import { useAuth } from "@/context/auth-context";
import { useClasses, pickRoom } from "@/hooks/use-classes";
import { logout } from "@/libs/auth/sign-out";
import { menu, ROLE_LABEL } from "@/config/navigation";

const AUTH = ["/", "/register", "/verify-email", "/reset-password"];
const Brand = ({ className = "mb-6", textClass = "" }: { className?: string; textClass?: string }) => (
  <div className={`flex items-center gap-[.7rem] leading-tight ${className}`}>
    <i className="grid size-[2.4rem] flex-none place-items-center rounded-lg bg-navy text-white"><GraduationCap size={20} /></i>
    <span className={textClass}><b>ASTU Class Info</b><small className="block opacity-70">ASTU Academic Portal</small></span></div>
);

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const auth = AUTH.includes(path);
  const [open, setOpen] = useState(false);
  const [folded, setFolded] = useState(false);
  const { user } = useAuth();
  const name = user ? [user.first_name, user.last_name].filter(Boolean).join(" ") : "";
  const { classes: rooms } = useClasses(!auth);
  const room = !auth && rooms.length ? pickRoom(rooms) : undefined;

  const unread = useUnreadCount(!auth && !!user);

  // Close the mobile drawer after navigating.
  const [shownPath, setShownPath] = useState(path);
  if (shownPath !== path) { setShownPath(path); setOpen(false); }

  // While the drawer is open, the page behind it must not scroll.
  useEffect(() => {
    if (!open) return;
    const page = document.documentElement;
    const before = page.style.overflow;
    page.style.overflow = "hidden";
    // The drawer only exists on narrow screens: let go if the window grows (e.g. rotation).
    const wide = window.matchMedia("(min-width: 40.01rem)");
    const close = () => { if (wide.matches) setOpen(false); };
    wide.addEventListener("change", close);
    return () => {
      page.style.overflow = before;
      wide.removeEventListener("change", close);
    };
  }, [open]);

  if (auth) return (
    <div className="relative grid h-screen grid-cols-[43fr_57fr] bg-panel max-[52rem]:grid-cols-1">
      <ThemeToggle className="absolute top-4 right-4" />
      <aside className="relative m-5 flex flex-col gap-6 overflow-hidden rounded-[18px] bg-navy bg-[linear-gradient(#ffffff0d_1px,transparent_1px),linear-gradient(90deg,#ffffff0d_1px,transparent_1px)] bg-size-[24px_24px] p-11 text-white max-[52rem]:hidden"><Brand />
        <div className="mt-[18vh]"><h2 className="text-[44px]">Your class,<br />connected.</h2>
          <p>Courses, class updates, materials, and conversations. All in one place.</p></div>
        <Art viewBox="64 -26 192 190" className="min-h-0 w-full flex-1" />
        <small>Adama Science and Technology University</small>
      </aside>
      <main className="grid place-items-center px-5 py-8">
        <div className="w-full max-w-[24rem] [&_h1]:mb-2 [&_h1]:text-[30px] [&_form]:mt-4 [&_form>button]:w-full [&_form>button]:bg-navy [&_form>button]:py-3 [&_form>button]:text-white">
          <Brand className="mb-8" />{children}</div></main>
    </div>
  );

  const role = !room && user?.is_staff ? "System Administrator" : ROLE_LABEL[room?.my_role ?? "student"];
  // The sidebar shrinks to icons when collapsed or on mid-size screens; the mobile drawer shows everything.
  const label = `group-data-collapsed:hidden max-[70rem]:hidden ${open ? "max-[40rem]:inline!" : ""}`;
  const extra = `group-data-collapsed:hidden max-[70rem]:hidden ${open ? "max-[40rem]:block!" : ""}`;
  const heading = `mx-3 mt-3.5 mb-1 text-[11px] font-bold tracking-[.1em] text-muted ${extra}`;
  const item = "flex flex-none items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-semibold";

  return (
    <div data-collapsed={folded || undefined} className="group grid min-h-screen grid-cols-[232px_minmax(0,1fr)] data-collapsed:grid-cols-[72px_minmax(0,1fr)] max-[70rem]:grid-cols-[72px_minmax(0,1fr)] max-[40rem]:block">
      <nav className={`sticky top-0 flex h-dvh flex-col gap-[.3rem] overflow-y-auto overscroll-contain border-r border-line bg-panel px-4 py-5 max-[40rem]:fixed max-[40rem]:inset-y-0 max-[40rem]:left-0 max-[40rem]:z-[2] max-[40rem]:w-68 ${open ? "" : "max-[40rem]:hidden"}`}>
        <Brand className="mb-6 text-[13px]" textClass={label} />
        <h6 className={heading}>WORKSPACE</h6>
        {menu(room, user?.is_staff).map(({ href, label: name, Icon }) => (
          <div key={href} className="contents">
            {name === "Notifications" && <h6 className={heading}>PREFERENCES</h6>}
            <Link href={href} title={name} className={`${item} no-underline hover:bg-soft ${path === href ? "bg-soft text-accent" : "text-muted"}`}>
              <span className="relative grid"><Icon size={18} />
                {href === "/notifications" && <Badge count={unread} />}</span>
              <span className={label}>{name}</span>
            </Link>
          </div>
        ))}
        <div className={`mt-auto rounded-lg bg-soft p-3 text-[12px] text-accent ${extra}`}>
          <small className="block text-[11px] tracking-[.08em] text-muted">SIGNED IN AS</small><b>{role}</b></div>
        <button className={`${item} mt-1.5 w-full border-0 bg-transparent text-muted`} onClick={logout}>
          <LogOut size={18} /><span className={label}>Log out</span>
        </button>
      </nav>
      {open && <div className="fixed inset-0 z-[1] hidden bg-[#0007] max-[40rem]:block" onClick={() => setOpen(false)} />}
      <div>
        <header className="sticky top-0 z-[1] flex h-[68px] items-center gap-4 border-b border-line bg-panel px-8 text-[13px] max-[40rem]:px-4">
          <button className="hidden border-0 bg-transparent p-0 text-ink max-[40rem]:block" aria-label="Menu" onClick={() => setOpen(true)}><Menu /></button>
          <button className={`${plain} max-[40rem]:hidden`} aria-label="Collapse menu" onClick={() => setFolded(!folded)}>
            <PanelLeft size={18} /></button>
          <b className="border-l border-line pl-4 text-muted max-[40rem]:hidden">{role} workspace</b>
          <form action="/search" className="ml-auto w-[250px] max-[40rem]:hidden">
            <input className="px-3 py-[7px] text-[12px]" name="q" type="search" placeholder="Search announcements, files…" aria-label="Search" />
          </form>
          <Link href="/notifications" className="relative grid text-ink"
            aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
            <Bell size={18} /><Badge count={unread} /></Link>
          {rooms.length > 1 && (
            <select className="w-auto max-w-[12rem]" aria-label="Switch class" value={room?.id} onChange={(e) => {
              sessionStorage.setItem("room", e.target.value);
              // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload intended
              location.assign("/dashboard");
            }}>
              {rooms.map((r) => <option key={r.id} value={r.id}>{r.name} {r.section}</option>)}
            </select>
          )}
          <span className="ml-auto font-semibold">{name}</span>
          <ThemeToggle />
        </header>
        <main className="px-8 py-7 max-[40rem]:px-4 max-[40rem]:py-5">{children}</main>
      </div>
    </div>
  );
}
