"use client";
import { empty, meta, panel, split } from "@/components/ui/styles";
import Form from "@/components/ui/form";
import { useCourses } from "@/hooks/use-class-content";
import { useRoom } from "@/hooks/use-classes";
import { createAnnouncement, uploadResource } from "@/libs/api";

export default function Publish() {
  const room = useRoom();
  const lecturer = room?.my_role === "lecturer";
  const { courses } = useCourses(lecturer ? room?.id : undefined);
  const course = lecturer ? courses[0]?.id ?? "" : "";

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
            onSubmit={async (v) => { await createAnnouncement(room.id, { ...v, ...target }); return "Posted."; }} />
        </section>
        <section className={`${panel} mb-6`}>
          <h2>Learning material</h2>
          <Form submit="Upload"
            fields={[{ name: "title", label: "Title" },
              { name: "category", label: "Type", options: ["lecture", "assignment", "reference", "other"]
                .map((id) => ({ id, name: id[0].toUpperCase() + id.slice(1) })) },
              { name: "files", label: "Files (10 MB each)", type: "file" }]}
            onSubmit={async (_, data) => {
              if (course) data.set("course", course);
              await uploadResource(room.id, data);
              return "Uploaded.";
            }} />
        </section>
      </div>
    </>
  );
}
