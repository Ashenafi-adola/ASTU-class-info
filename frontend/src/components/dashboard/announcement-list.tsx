import { empty, list, meta, tag } from "@/components/ui/styles";
import type { Announcement, Course } from "@/libs/types";

export default function AnnouncementList({ items, courses }: { items: Announcement[]; courses: Course[] }) {
  if (!items.length) return <p className={empty}>No announcements yet.</p>;
  return (
    <ul className={list}>{items.map((n) => (
      <li key={n.id}>
        <span className={`${tag} ${n.course ? "bg-soft" : "bg-tealbg text-teal"}`}>
          {courses.find((c) => c.id === n.course)?.code ?? "Class update"}</span>
        <div><strong>{n.title}</strong></div><p className={meta}>{n.content}</p>
        <p className={meta}>{new Date(n.created_at).toLocaleDateString("en-GB",
          { day: "numeric", month: "short" })} · {n.author_name}</p>
      </li>))}</ul>
  );
}
