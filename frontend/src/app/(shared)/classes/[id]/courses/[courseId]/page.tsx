"use client";
import PostActions from "@/components/class/post-actions";
import ReportButton from "@/components/reports/report-button";
import Paged from "@/components/search/paged";
import { chip, meta, note } from "@/components/ui/styles";
import { useCourseContent, useCourses } from "@/hooks/use-class-content";
import { useClasses } from "@/hooks/use-classes";
import { listAnnouncements, listResources } from "@/libs/api";
import { downloadFile } from "@/libs/download";
import { Download } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

export default function CoursePage() {
  const { id, courseId } = useParams<{ id: string; courseId: string }>();
  const { classes } = useClasses();
  const role = classes.find((c) => c.id === id)?.my_role;
  const { courses, error: courseError } = useCourses(id);
  const course = courses.find((c) => c.id === courseId);
  const { news, files } = useCourseContent(id, courseId);
  const [actionError, setError] = useState("");
  const error = actionError || courseError || news.error || files.error;
  const teaches = role === "lecturer" && !!course;

  return (
    <>
      <Link href={`/classes/${id}`}>Back to class</Link>
      <h1>{course ? `${course.code}: ${course.name}` : "Course"}</h1>
      {course && <p className={meta}>{course.lecturer_name ?? "No lecturer yet"}</p>}
      {course?.lecturer && role !== "lecturer" && <ReportButton type="account" id={course.lecturer} label="Report lecturer" />}
      <p role="alert" className={note}>{error}</p>

      <h2>Announcements</h2>
      <Paged key={`news:${news.data?.results[0]?.id}`} first={news.data}
        load={(page) => listAnnouncements(id, { course: courseId, page })}
        render={(n) => <>
          <strong>{n.title}</strong><p>{n.content}</p>
          {teaches && <PostActions kind="announcements" room={id} id={n.id} title={n.title} body={n.content} onError={setError} />}
        </>} />

      <h2 className="mt-6">Resources</h2>
      <Paged key={`files:${files.data?.results[0]?.id}`} first={files.data}
        load={(page) => listResources(id, { course: courseId, page })}
        render={(r) => <>
          <strong>{r.title}</strong><div className={meta}>{r.category}</div>
          {r.files.map((f) => (
            <button key={f.id} className={chip} onClick={() => downloadFile(id, f.id)}><Download size={13} />{f.original_name}</button>
          ))}
          {teaches && <PostActions kind="resources" room={id} id={r.id} title={r.title} onError={setError} />}
        </>} />
    </>
  );
}
