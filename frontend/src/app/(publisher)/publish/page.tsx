"use client";
import { empty, meta, panel, split } from "@/components/ui/styles";
import { useEffect, useState } from "react";
import Form from "@/components/ui/Form";
import { api } from "@/libs/http";
import { useRoom } from "@/hooks/useRoom";

export default function Publish() {
  const room = useRoom();
  const [courses, setCourses] = useState<{ id: string; name: string }[]>([]);
  const [course, setCourse] = useState("");
  const lecturer = room?.my_role === "lecturer";

  useEffect(() => {
    if (room?.my_role === "lecturer") api<{ id: string; name: string }[]>(`courses/${room.id}/`)
      .then((c) => { setCourses(c); setCourse(c[0]?.id ?? ""); }).catch(console.error);
  }, [room]);

  if (!room) return <p className={empty}>Join a class first.</p>;
  if (room.my_role === "student") return <p className={empty}>Students can’t publish.</p>;
  const target = lecturer ? { course } : {};

  return (
    <>
      <h1>Publish</h1>
      <p className={meta}>{lecturer ? `To your course: ${courses[0]?.name ?? "…"}` : "To the whole class"}</p>
      <div className={split}>
        <section className={`${panel} mb-6`}>
          <h2>Announcement</h2>
          <Form submit="Post announcement"
            fields={[{ name: "title", label: "Title" }, { name: "content", label: "Message", type: "textarea" }]}
            onSubmit={async (v) => { await api(`announcements/${room.id}/`, { ...v, ...target }); return "Posted."; }} />
        </section>
        <section className={`${panel} mb-6`}>
          <h2>Learning material</h2>
          <Form submit="Upload"
            fields={[{ name: "title", label: "Title" },
              { name: "category", label: "Type", options: ["lecture", "assignment", "reference", "other"]
                .map((id) => ({ id, name: id })) },
              { name: "files", label: "Files (10 MB each)", type: "file" }]}
            onSubmit={async (_, data) => {
              if (course) data.set("course", course);
              await api(`resources/${room.id}/`, data);
              return "Uploaded.";
            }} />
        </section>
      </div>
    </>
  );
}
