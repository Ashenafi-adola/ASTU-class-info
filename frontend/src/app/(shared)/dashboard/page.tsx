"use client";
import { list, meta, row, tag } from "@/components/ui/styles";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import AnnouncementList from "@/components/dashboard/AnnouncementList";
import CourseCards from "@/components/dashboard/CourseCards";
import ResourceList from "@/components/dashboard/ResourceList";
import Art from "@/components/ui/Art";
import type { Announcement, Classroom, Course, Resource } from "@/types";

const MOCK_CLASSES: Classroom[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Introduction to Computing",
    section: "A",
    academic_year: "2025/2026",
    semester: 1,
    status: "active",
    my_role: "student",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    name: "Programming Fundamentals",
    section: "B",
    academic_year: "2025/2026",
    semester: 1,
    status: "active",
    my_role: "student",
  },
];

const MOCK_COURSES: Course[] = [
  { id: "course-1", code: "CS101", name: "Introduction to Programming", lecturer_name: "Dr. Hana Bekele" },
  { id: "course-2", code: "MATH105", name: "Discrete Mathematics", lecturer_name: "Mr. Dawit Alemu" },
  { id: "course-3", code: "CS103", name: "Computer Systems", lecturer_name: null },
];

const MOCK_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "announcement-1",
    title: "Welcome to the new semester",
    content: "Check your course pages for the updated schedule and learning materials.",
    course: null,
    author_name: "ASTU Academic Office",
    created_at: "2026-01-12T09:00:00Z",
  },
  {
    id: "announcement-2",
    title: "Programming lab starts this week",
    content: "Bring your laptop and review the first two chapters before your lab session.",
    course: "course-1",
    author_name: "Dr. Hana Bekele",
    created_at: "2026-01-10T12:30:00Z",
  },
];

const MOCK_RESOURCES: Resource[] = [
  {
    id: "resource-1",
    title: "Programming course notes",
    category: "Lecture notes",
    course: "course-1",
    files: [
      { id: "file-1", original_name: "Week 1 - Programming Basics.pdf", size_bytes: 842752 },
      { id: "file-2", original_name: "Week 2 - Variables and Types.pdf", size_bytes: 1204224 },
    ],
  },
  {
    id: "resource-2",
    title: "Semester schedule",
    category: "Schedule",
    course: null,
    files: [{ id: "file-3", original_name: "ASTU Semester Schedule.pdf", size_bytes: 512000 }],
  },
];

export default function Dashboard() {
  const classes = MOCK_CLASSES;
  const courses = MOCK_COURSES;
  const news = MOCK_ANNOUNCEMENTS;
  const resources = MOCK_RESOURCES;
  const first = "Student";
  const room = classes[0];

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
            <ResourceList items={resources} courses={courses} />
          </section>
        </div>
        <div>
          {head("Announcements", "View all")}
          <section className="mb-6"><AnnouncementList items={news} courses={courses} /></section>
        </div>
      </div>
      <section>
        <h2>My classes</h2>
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
      <div className="mt-2 flex justify-between text-[11px] text-muted"><span>Adama Science and Technology University</span>
        <span>{room && `Academic year ${room.academic_year}`}</span></div>
    </>
  );
}
