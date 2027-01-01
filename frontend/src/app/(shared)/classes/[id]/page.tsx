"use client";
import { ask } from "@/libs/dialog";
import { chip, danger, empty as blank, list, meta, note, panel, quiet, row, tag } from "@/components/ui/styles";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import PostActions from "@/components/class/post-actions";
import Representatives from "@/components/class/representatives";
import ReportButton from "@/components/reports/report-button";
import { useAnnouncements, useCourses, useResources } from "@/hooks/use-class-content";
import { useClasses } from "@/hooks/use-classes";
import { createClassCode, leaveClass, revokeClassCode } from "@/libs/api";
import { downloadFile } from "@/libs/download";
import { openRoom } from "@/libs/open-room";
import { Download, MessageCircle } from "lucide-react";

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

  // You manage what you publish: representatives class-wide posts, lecturers their course.
  const mine = (course: string | null) => role === "representative" ? !course
    : role === "lecturer" && courses.some((c) => c.id === course);

  const empty = (text: string) => <p className={blank}>{text}</p>;

  return (
    <>
      <div className={row}>
        <div>
          <h1>{room?.name ?? "Class"}</h1>
          {room && <p className={meta}>Section {room.section}, {room.academic_year}</p>}
        </div>
        {(role === "student" || role === "representative") && (
          <Link href={`/classes/${id}/discussion`} className="inline-flex items-center gap-2 rounded-[9px] bg-navy px-4 py-2.5 text-[13px] font-semibold text-white no-underline"><MessageCircle size={16} />Open discussion</Link>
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
          <button className={quiet} onClick={() => {
            ask({ title: "Revoke the class code?", message: "Nobody will be able to join with it.", action: "Revoke", danger: true })
              .then((yes) => yes ? revokeClassCode(id).then(() => setCode("")) : undefined)
              .catch((e) => setError(e.message));
          }}>Revoke code</button>
        </div>
      )}
      {role === "lecturer" && <Representatives room={id} />}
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
            {mine(n.course) && <PostActions kind="announcements" room={id} id={n.id} title={n.title} body={n.content} onError={setError} />}
          </li>
        ))}</ul>
      ) : empty("No announcements yet. New posts will show here."))}
      {tab === "Resources" && (resources.length ? (
        <ul className={list}>{resources.map((r) => (
          <li key={r.id} className={row}>
            <div><strong>{r.title}</strong><div className={`${meta} capitalize`}>{r.category}</div>
              {r.files.map((f) => (
                <button key={f.id} className={chip} onClick={() => downloadFile(id, f.id)}><Download size={13} />{f.original_name}</button>
              ))}
              {mine(r.course) && <PostActions kind="resources" room={id} id={r.id} title={r.title} onError={setError} />}
            </div>
            <span className={`${tag} bg-soft`}>{where(r.course)}</span>
          </li>
        ))}</ul>
      ) : empty("No resources yet. Shared files will show here."))}
      {tab === "Courses" && (courses.length ? (
        <ul className={list}>{courses.map((c) => (
          <li key={c.id}>
            <Link href={`/classes/${id}/courses/${c.id}`}><strong>{c.code}: {c.name}</strong></Link>
            <div className={meta}>{c.lecturer_name ?? "No lecturer yet"}</div>
            {c.lecturer && role !== "lecturer" && <ReportButton type="account" id={c.lecturer} label="Report lecturer" />}
          </li>
        ))}</ul>
      ) : empty("No courses yet."))}
      {room && (
        <div className="mt-8 flex flex-wrap items-start justify-between gap-3 border-t border-line pt-4">
          <ReportButton type="class" id={id} label="Report class" />
          {role !== "lecturer" && (
            <button className={danger} onClick={() => {
              ask({ title: "Leave this class?", message: "You lose access to its posts and chat.", action: "Leave", danger: true })
                .then((yes) => yes ? leaveClass(id).then(() => openRoom()) : undefined).catch((e) => setError(e.message));
            }}>Leave class</button>
          )}
        </div>
      )}
    </>
  );
}
