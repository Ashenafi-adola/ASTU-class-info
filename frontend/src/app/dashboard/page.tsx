"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Form from "@/components/Form";
import { Download } from "lucide-react";
import { menu, pick } from "@/lib/room";
import { api, Classroom, Page } from "@/lib/api";

type Course = { id: string; code: string; name: string; lecturer_name: string | null };
type News = { id: string; title: string; content: string };
type Resource = { id: string; title: string; files: { id: string; original_name: string }[] };

export default function Dashboard() {
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [news, setNews] = useState<News[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const room = classes.length ? pick(classes) : undefined;
  const load = useCallback(
    () => api<Page<Classroom>>("classes/").then((p) => setClasses(p.results)), []);

  useEffect(() => {
    load().catch(console.error);
    api<{ id: string; name: string }[]>("universities/departments/")
      .then(setDepartments).catch(console.error);
  }, [load]);

  useEffect(() => {
    if (!room) return;
    api<Course[]>(`courses/${room.id}/`).then(setCourses).catch(console.error);
    api<Page<News>>(`announcements/${room.id}/`).then((p) => setNews(p.results.slice(0, 3)))
      .catch(console.error);
    api<Page<Resource>>(`resources/${room.id}/`).then((p) => setResources(p.results.slice(0, 3)))
      .catch(console.error);
  }, [room]);

  const download = (file: string) => api<{ url: string }>(`resources/${room?.id}/files/${file}/url/`)
    .then((r) => location.assign(r.url)).catch((e) => alert(e.message));

  return (
    <>
      <div className="hero">
        <h1>Welcome back</h1>
        {room ? <>
          <p>{room.name}, section {room.section}, {room.academic_year}</p>
          <Link href={`/classes/${room.id}`}>View my class</Link>
        </> : <p>Join or create a class to get started.</p>}
      </div>
      <div className="quick">
        {menu(room).slice(1).map((m) => <Link key={m.href} href={m.href}>{m.label}</Link>)}
      </div>
      {courses.length > 0 && <>
        <h2>My courses</h2>
        <div className="cards">{courses.map((c) => (
          <div className="panel" key={c.id}>
            <span className="tag">{c.code}</span><b>{c.name}</b>
            <span className="meta">{c.lecturer_name ?? "No lecturer yet"}</span>
          </div>
        ))}</div>
      </>}
      <div className="split">
        <div>
          <section>
            <h2>Announcements</h2>
            {news.length ? <ul className="list">{news.map((n) => (
              <li key={n.id}><strong>{n.title}</strong><p>{n.content}</p></li>
            ))}</ul> : <p className="empty">No announcements yet.</p>}
          </section>
          <section>
            <h2>Learning resources</h2>
            {resources.length ? <ul className="list">{resources.flatMap((r) => r.files.map((f) => (
              <li key={f.id} className="row">
                <div><strong>{f.original_name}</strong><div className="meta">{r.title}</div></div>
                <button className="quiet" aria-label={`Download ${f.original_name}`}
                  onClick={() => download(f.id)}><Download size={16} /></button>
              </li>
            )))}</ul> : <p className="empty">No files yet.</p>}
          </section>
          <h2>My classes</h2>
        {classes.length === 0 ? (
          <p className="empty">No classes yet. Join one with a code, or create one.</p>
        ) : (
          <ul className="list">
            {classes.map((c) => (
              <li key={c.id} className="row">
                <div>
                  <Link href={`/classes/${c.id}`}><strong>{c.name}</strong></Link>
                  <div className="meta">
                    Section {c.section}, {c.academic_year}, semester {c.semester}
                  </div>
                </div>
                <span className="tag">{c.my_role}</span>
              </li>
            ))}
          </ul>
        )}
        </div>
        <aside className="stack">
          <section className="panel">
            <h2>Join a class</h2>
            <Form submit="Join" fields={[{ name: "code", label: "Invitation code" }]}
              onSubmit={async (v) => { await api("classes/join/", v); await load(); return "Joined."; }} />
          </section>
          <section className="panel">
            <h2>Create a class</h2>
            <Form submit="Create class"
              fields={[{ name: "department", label: "Department", options: departments },
                       { name: "name", label: "Class name" }, { name: "section", label: "Section" },
                       { name: "academic_year", label: "Academic year" },
                       { name: "semester", label: "Semester", type: "number" }]}
              onSubmit={async (v) => { await api("classes/", v); await load(); return "Class created."; }} />
          </section>
        </aside>
      </div>
    </>
  );
}
