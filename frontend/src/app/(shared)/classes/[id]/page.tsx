"use client";
import { empty as blank, list, meta, note, panel, row, tag } from "@/components/ui/styles";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useAnnouncements, useCourses, useResources } from "@/hooks/use-class-content";
import { useClasses } from "@/hooks/use-classes";
import { createClassCode } from "@/libs/api";

export default function ClassPage() {
  const { id } = useParams<{ id: string }>();
  const { classes, error: classError } = useClasses();
  const room = classes.find((c) => c.id === id);
  const role = room?.my_role;
  const { courses, error: courseError } = useCourses(id);
  const { announcements: news, error: newsError } = useAnnouncements(id);
  const { resources, error: resourceError } = useResources(id);
  const [code, setCode] = useState("");
  const [actionError, setError] = useState("");
  const [tab, setTab] = useState("Announcements");
  const error = actionError || classError || courseError || newsError || resourceError;

  const where = (courseId: string | null) =>
    courseId ? courses.find((c) => c.id === courseId)?.code : "Class-wide";

  const empty = (text: string) => <p className={blank}>{text}</p>;

  return (
    <>
      <div className={row}>
        <div>
          <h1>{room?.name ?? "Class"}</h1>
          {room && <p className={meta}>Section {room.section}, {room.academic_year}</p>}
        </div>
        {(role === "student" || role === "representative") && (
          <Link href={`/classes/${id}/discussion`}>Open class discussion</Link>
        )}
      </div>
      <p role="alert" className={note}>{error}</p>
      {role === "representative" && (
        <div className={`${panel} ${row}`}>
          <span>{code ? <>Class code: <strong>{code}</strong></> : "Invite students with a class code."}</span>
          <button onClick={() => createClassCode(id)
            .then((r) => setCode(r.code)).catch((e) => setError(e.message))}>
            New class code
          </button>
        </div>
      )}
      <nav className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
        {["Announcements", "Resources", "Courses"].map((name) => (
          <button key={name} className="rounded-none border-0 border-b-3 border-transparent bg-transparent text-muted aria-pressed:border-accent aria-pressed:text-ink" aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>
        ))}
      </nav>
      {tab === "Announcements" && (news.length ? (
        <ul className={list}>{news.map((n) => (
          <li key={n.id}>
            <div className={row}><strong>{n.title}</strong><span className={`${tag} bg-soft`}>{where(n.course)}</span></div>
            <p>{n.content}</p>
          </li>
        ))}</ul>
      ) : empty("No announcements yet."))}
      {tab === "Resources" && (resources.length ? (
        <ul className={list}>{resources.map((r) => (
          <li key={r.id} className={row}>
            <div><strong>{r.title}</strong><div className={meta}>{r.category}</div></div>
            <span className={`${tag} bg-soft`}>{where(r.course)}</span>
          </li>
        ))}</ul>
      ) : empty("No resources yet."))}
      {tab === "Courses" && (courses.length ? (
        <ul className={list}>{courses.map((c) => (
          <li key={c.id}>
            <strong>{c.code}: {c.name}</strong>
            <div className={meta}>{c.lecturer_name ?? "No lecturer yet"}</div>
          </li>
        ))}</ul>
      ) : empty("No courses yet."))}
    </>
  );
}
