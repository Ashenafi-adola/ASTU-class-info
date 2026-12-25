"use client";
import { list, meta, panel, quiet, row, split } from "@/components/ui/styles";
import { useCallback, useEffect, useState } from "react";
import Form from "@/components/ui/Form";
import { api } from "@/libs/http";
import { useRoom } from "@/hooks/useRoom";

type Course = { id: string; code: string; name: string; lecturer_name: string | null };

export default function Courses() {
  const room = useRoom();
  const [courses, setCourses] = useState<Course[]>([]);
  const [invite, setInvite] = useState("");
  const load = useCallback(async () => {
    if (room) await api<Course[]>(`courses/${room.id}/`).then(setCourses).catch(console.error);
  }, [room]);
  useEffect(() => { load(); }, [load]);

  const issue = (path: string, label: string) => api<{ code: string }>(path, {})
    .then((r) => setInvite(`${label}: ${r.code}`)).catch((e) => setInvite(e.message));

  if (!room) return null;
  return (
    <>
      <h1>Courses & invites</h1>
      <div className={`${panel} ${row}`}>
        <span>{invite || "Codes last 7 days. A new code replaces the old one."}</span>
        <button onClick={() => issue(`classes/${room.id}/code/`, "Student code")}>Invite students</button>
      </div>
      <br />
      <div className={split}>
        <ul className={list}>{courses.map((c) => (
          <li key={c.id} className={row}>
            <div><strong>{c.code}: {c.name}</strong>
              <div className={meta}>{c.lecturer_name ?? "No lecturer yet"}</div></div>
            {c.lecturer_name ? (
              <button className={quiet} onClick={() => {
                if (confirm(`Remove ${c.lecturer_name}?`))
                  api(`courses/${room.id}/${c.id}/lecturer/`, undefined, "DELETE").then(load)
                    .catch((e) => setInvite(e.message));
              }}>Remove lecturer</button>
            ) : (
              <button className={quiet}
                onClick={() => issue(`courses/${room.id}/${c.id}/lecturer/`, `${c.code} lecturer code`)}>
                Invite lecturer
              </button>
            )}
          </li>
        ))}</ul>
        <section className={`${panel} mb-6`}>
          <h2>Add a course</h2>
          <Form submit="Add course"
            fields={[{ name: "code", label: "Course code" }, { name: "name", label: "Course name" }]}
            onSubmit={async (v) => { await api(`courses/${room.id}/`, v); await load(); return "Added."; }} />
        </section>
      </div>
    </>
  );
}
