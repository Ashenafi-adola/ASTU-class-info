"use client";
import { list, meta, note, row, tag } from "@/components/ui/styles";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import AnnouncementList from "@/components/dashboard/announcement-list";
import CourseCards from "@/components/dashboard/course-cards";
import ResourceList from "@/components/dashboard/resource-list";
import Art from "@/components/ui/art";
import JoinOrCreate from "@/components/classes/join-or-create";
import { useAuth } from "@/context/auth-context";
import { useAnnouncements, useCourses, useResources } from "@/hooks/use-class-content";
import { pickRoom, useClasses } from "@/hooks/use-classes";
import { downloadFile } from "@/libs/download";

export default function Dashboard() {
  const { user } = useAuth();
  const { classes, loading, error: classError } = useClasses();
  const room = classes.length ? pickRoom(classes) : undefined;
  const { courses, error: courseError } = useCourses(room?.id);
  const { announcements, error: newsError } = useAnnouncements(room?.id);
  const { resources, error: resourceError } = useResources(room?.id);
  const news = announcements.slice(0, 5);
  const first = user?.first_name;
  const error = classError || courseError || newsError || resourceError;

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
          : <p className="mt-0 mb-4 opacity-80">{loading ? "Loading your class…" : "Join or create a class to get started."}</p>}
      </div>
      <p role="alert" className={note}>{error}</p>
      {!loading && !classError && !room && <JoinOrCreate />}
      {room && <>
      <div className="grid grid-cols-[minmax(0,1fr)_324px] items-start gap-6 max-[70rem]:grid-cols-1">
        <div>
          {head("My courses", "All courses")}
          <CourseCards courses={courses} href={all} />
          <section className="mb-6">
            {head("Learning resources", "Browse files")}
            <ResourceList items={resources.slice(0, 5)} courses={courses} onDownload={(file) => downloadFile(room.id, file)} />
          </section>
        </div>
        <div>
          {head("Announcements", "View all")}
          <section className="mb-6"><AnnouncementList items={news} courses={courses} /></section>
        </div>
      </div>
      <section>
        <div className={row}><h2>My classes</h2><Link href="/classes" className="text-[12px] font-bold no-underline">Join or create a class <ArrowRight size={13} /></Link></div>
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
      </section>
      </>}
      <div className="mt-2 flex justify-between text-[11px] text-muted"><span>Adama Science and Technology University</span>
        <span>{room && `Academic year ${room.academic_year}`}</span></div>
    </>
  );
}
