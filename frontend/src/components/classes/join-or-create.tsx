"use client";
import Form from "@/components/ui/form";
import { meta, panel, split } from "@/components/ui/styles";
import { useQuery } from "@/hooks/use-query";
import { createClass, joinClass, listDepartments } from "@/libs/api";
import { openRoom } from "@/libs/open-room";

export default function JoinOrCreate() {
  const { data: departments, error } = useQuery("departments", listDepartments);

  return (
    <div className={split}>
      <section className={`${panel} mb-6`}>
        <h2>Create a class</h2>
        <p className={meta}>You become its first class representative.</p>
        {departments?.length ? (
          <Form submit="Create class"
            fields={[
              { name: "department", label: "Department", options: departments },
              { name: "name", label: "Class name" },
              { name: "section", label: "Section" },
              { name: "academic_year", label: "Academic year", placeholder: "2026/2027" },
              { name: "semester", label: "Semester", options: ["1", "2", "3"].map((id) => ({ id, name: id })) },
            ]}
            onSubmit={async (v) => openRoom((await createClass(v)).id)} />
        ) : <p className={meta}>{error ?? (departments ? "No departments are set up yet." : "Loading departments…")}</p>}
      </section>
      <section className={`${panel} mb-6`}>
        <h2>Join with a code</h2>
        <p className={meta}>Students use the class code. Lecturers use their course code.</p>
        <Form submit="Join" fields={[{ name: "code", label: "Invitation code" }]}
          onSubmit={async (v) => openRoom((await joinClass(v)).id)} />
      </section>
    </div>
  );
}
