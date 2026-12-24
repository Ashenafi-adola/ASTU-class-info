"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api, Classroom, Page } from "@/lib/api";

type Course = { id: string; code: string; name: string; lecturer_name: string | null };
type Item = { id: string; title: string; content?: string; category?: string;
  course: string | null };

export default function ClassPage() {
  const { id } = useParams<{ id: string }>();
  const [role, setRole] = useState<Classroom["my_role"]>();
  const [courses, setCourses] = useState<Course[]>([]);
  const [news, setNews] = useState<Item[]>([]);
  const [resources, setResources] = useState<Item[]>([]);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState("Announcements");
  const [room, setRoom] = useState<Classroom>();

  useEffect(() => {
    const fail = (e: Error) => setError(e.message);
    api<Page<Classroom>>("classes/")
      .then((p) => {
        const found = p.results.find((c) => c.id === id);
        setRoom(found);
        setRole(found?.my_role);
      }).catch(fail);
    api<Course[]>(`courses/${id}/`).then(setCourses).catch(fail);
    api<Page<Item>>(`announcements/${id}/`).then((p) => setNews(p.results)).catch(fail);
    api<Page<Item>>(`resources/${id}/`).then((p) => setResources(p.results)).catch(fail);
  }, [id]);

  const where = (courseId: string | null) =>
    courseId ? courses.find((c) => c.id === courseId)?.code : "Class-wide";

  const empty = (text: string) => <p className="empty">{text}</p>;

  return (
    <>
      <div className="row">
        <div>
          <h1>{room?.name ?? "Class"}</h1>
          {room && <p className="meta">Section {room.section}, {room.academic_year}</p>}
        </div>
        {(role === "student" || role === "representative") && (
          <Link href={`/classes/${id}/discussion`}>Open class discussion</Link>
        )}
      </div>
      <p role="alert">{error}</p>
      {role === "representative" && (
        <div className="panel row">
          <span>{code ? <>Class code: <strong>{code}</strong></> : "Invite students with a class code."}</span>
          <button onClick={() => api<{ code: string }>(`classes/${id}/code/`, {})
            .then((r) => setCode(r.code)).catch((e) => setError(e.message))}>
            New class code
          </button>
        </div>
      )}
      <nav className="tabs">
        {["Announcements", "Resources", "Courses"].map((name) => (
          <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>
        ))}
      </nav>
      {tab === "Announcements" && (news.length ? (
        <ul className="list">{news.map((n) => (
          <li key={n.id}>
            <div className="row"><strong>{n.title}</strong><span className="tag">{where(n.course)}</span></div>
            <p>{n.content}</p>
          </li>
        ))}</ul>
      ) : empty("No announcements yet."))}
      {tab === "Resources" && (resources.length ? (
        <ul className="list">{resources.map((r) => (
          <li key={r.id} className="row">
            <div><strong>{r.title}</strong><div className="meta">{r.category}</div></div>
            <span className="tag">{where(r.course)}</span>
          </li>
        ))}</ul>
      ) : empty("No resources yet."))}
      {tab === "Courses" && (courses.length ? (
        <ul className="list">{courses.map((c) => (
          <li key={c.id}>
            <strong>{c.code}: {c.name}</strong>
            <div className="meta">{c.lecturer_name ?? "No lecturer yet"}</div>
          </li>
        ))}</ul>
      ) : empty("No courses yet."))}
    </>
  );
}
