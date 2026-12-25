"use client";
import { empty, list, meta, panel, row, split, tag } from "@/components/ui/styles";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Form from "@/components/ui/Form";
import { ArrowRight } from "lucide-react";
import AnnouncementList from "@/components/dashboard/AnnouncementList";
import CourseCards from "@/components/dashboard/CourseCards";
import ResourceList from "@/components/dashboard/ResourceList";
import Art from "@/components/ui/Art";
import { menu } from "@/config/navigation";
import { pick } from "@/hooks/useRoom";
import { getMe } from "@/services/accounts";
import { createClass, joinClass, listClasses, listDepartments } from "@/services/classes";
import { listAnnouncements, listCourses, listResources } from "@/services/content";
import type { Announcement, Classroom, Course, Resource } from "@/types";

export default function Dashboard() {
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [news, setNews] = useState<Announcement[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [first, setFirst] = useState("");
  const room = classes.length ? pick(classes) : undefined;
  const load = useCallback(
    () => listClasses().then((p) => setClasses(p.results)), []);

  useEffect(() => {
    load().catch(console.error);
    listDepartments()
      .then(setDepartments).catch(console.error);
  }, [load]);

  useEffect(() => {
    getMe().then((u) => setFirst(u.full_name.split(" ")[0])).catch(() => {});
    if (!room) return;
    const q = new URLSearchParams(location.search).get("q") ?? "";
    listCourses(room.id).then(setCourses).catch(console.error);
    listAnnouncements(room.id, q).then((p) => setNews(p.results.slice(0, 3)))
      .catch(console.error);
    listResources(room.id, q).then((p) => setResources(p.results.slice(0, 3)))
      .catch(console.error);
  }, [room]);

  const all = room ? `/classes/${room.id}` : "/dashboard";
  const head = (title: string, link: string) => (
    <div className="mb-3 flex items-center justify-between"><h2 className="m-0 text-[18px]">{title}</h2><Link href={all} className="text-[12px] font-bold no-underline">{link} <ArrowRight size={13} /></Link></div>
  );

  return (
    <>
      <div className="mb-[18px] flex justify-between text-[11px] font-bold tracking-[.1em] text-teal uppercase"><span>Overview</span><span className="font-normal tracking-normal text-muted normal-case">{new Date().toLocaleDateString("en-GB",
        { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span></div>
      <div className="relative mb-6 min-h-[188px] overflow-hidden rounded-[14px] bg-navy p-6 text-white">
        <Art className="absolute top-0 right-0 h-full max-[40rem]:opacity-30" />
        {room && <small className="font-bold tracking-[.1em] text-[#a9e3d2] uppercase">Semester 0{room.semester} / {room.academic_year}</small>}
        <h1 className="my-1.5 text-[32px]">Welcome back{first && `, ${first}`}</h1>
        {room ? <><p className="mt-0 mb-4 opacity-80">{room.name} · Section {room.section}</p><Link href={all} className="inline-block rounded-[7px] bg-white px-4 py-[.55rem] font-semibold text-navy no-underline dark:bg-[#172436] dark:text-white">View my class</Link></>
          : <p className="mt-0 mb-4 opacity-80">Join or create a class to get started.</p>}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_324px] items-start gap-6 max-[70rem]:grid-cols-1">
        <div>
          {head("My courses", "All courses")}
          <CourseCards courses={courses} href={all} />
          <section className="mb-6">
            {head("Learning resources", "Browse files")}
            <ResourceList room={room?.id ?? ""} items={resources} courses={courses} />
          </section>
        </div>
        <div>
          {head("Announcements", "View all")}
          <section className="mb-6"><AnnouncementList items={news} courses={courses} /></section>
        </div>
      </div>
      <details open={!room}>
        <summary className="mb-3 cursor-pointer font-bold">Join, create or switch class</summary>
        <div className={split}><div>
          <h2>My classes</h2>
        {classes.length === 0 ? (
          <p className={empty}>No classes yet. Join one with a code, or create one.</p>
        ) : (
          <ul className={list}>
            {classes.map((c) => (
              <li key={c.id} className={row}>
                <div>
                  <Link href={`/classes/${c.id}`}><strong>{c.name}</strong></Link>
                  <div className={meta}>
                    Section {c.section}, {c.academic_year}, semester {c.semester}
                  </div>
                </div>
                <span className={`${tag} bg-soft`}>{c.my_role}</span>
              </li>
            ))}
          </ul>
        )}
        </div>
        <aside className="grid gap-4">
          <section className={`${panel} mb-6`}>
            <h2>Join a class</h2>
            <Form submit="Join" fields={[{ name: "code", label: "Invitation code" }]}
              onSubmit={async (v) => { await joinClass(v); await load(); return "Joined."; }} />
          </section>
          <section className={`${panel} mb-6`}>
            <h2>Create a class</h2>
            <Form submit="Create class"
              fields={[{ name: "department", label: "Department", options: departments },
                       { name: "name", label: "Class name" }, { name: "section", label: "Section" },
                       { name: "academic_year", label: "Academic year" },
                       { name: "semester", label: "Semester", type: "number" }]}
              onSubmit={async (v) => { await createClass(v); await load(); return "Class created."; }} />
          </section>
        </aside>
        </div>
      </details>
      <div className="mt-2 flex justify-between text-[11px] text-muted"><span>Adama Science and Technology University</span>
        <span>{room && `Academic year ${room.academic_year}`}</span></div>
    </>
  );
}
