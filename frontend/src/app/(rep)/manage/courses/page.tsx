"use client";
import { ask } from "@/libs/dialog";
import { danger, list, meta, panel, quiet, row, split } from "@/components/ui/styles";
import { useState } from "react";
import Form from "@/components/ui/form";
import { useCourses } from "@/hooks/use-class-content";
import { useRoom } from "@/hooks/use-classes";
import { createClassCode, createCourse, inviteLecturer, removeLecturer } from "@/libs/api";

export default function Courses() {
  const room = useRoom();
  const { courses } = useCourses(room?.id);
  const [invite, setInvite] = useState("");

  const issue = (request: Promise<{ code: string }>, label: string) => request
    .then((r) => setInvite(`${label}: ${r.code}`)).catch((e) => setInvite(e.message));

  if (!room) return null;
  return (
    <>
      <h1>Courses & invites</h1>
      <div className={`${panel} ${row}`}>
        <span>{invite || "Codes last 7 days. A new code replaces the old one."}</span>
        <button onClick={() => issue(createClassCode(room.id), "Student code")}>Invite students</button>
      </div>
      <br />
      <div className={split}>
        <ul className={list}>{courses.map((c) => (
          <li key={c.id} className={row}>
            <div><strong>{c.code}: {c.name}</strong>
              <div className={meta}>{c.lecturer_name ?? "No lecturer yet"}</div></div>
            {c.lecturer_name ? (
              <button className={danger} onClick={() => {
                ask({ title: `Remove ${c.lecturer_name}?`, message: `They stop lecturing ${c.code}.`, action: "Remove", danger: true })
                  .then((yes) => yes ? removeLecturer(room.id, c.id) : undefined)
                  .catch((e) => setInvite(e.message));
              }}>Remove lecturer</button>
            ) : (
              <button className={quiet}
                onClick={() => issue(inviteLecturer(room.id, c.id), `${c.code} lecturer code`)}>
                Invite lecturer
              </button>
            )}
          </li>
        ))}</ul>
        <section className={`${panel} mb-6`}>
          <h2>Add a course</h2>
          <Form submit="Add course"
            fields={[{ name: "code", label: "Course code" }, { name: "name", label: "Course name" }]}
            onSubmit={async (v) => { await createCourse(room.id, v); return "Added."; }} />
        </section>
      </div>
    </>
  );
}
