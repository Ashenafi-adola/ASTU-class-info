import { empty, ico, list, meta, plain } from "@/components/ui/styles";
import { Download, FileText } from "lucide-react";
import { getFileUrl } from "@/services/content";
import type { Course, Resource } from "@/types";

const size = (n: number) => n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`;

export default function ResourceList({ room, items, courses }:
  { room: string; items: Resource[]; courses: Course[] }) {
  if (!items.length) return <p className={empty}>No files yet.</p>;
  return (
    <ul className={list}>{items.flatMap((r) => r.files.map((f) => (
      <li key={f.id} className="flex items-center gap-3">
        <span className={`${ico} bg-soft text-accent`}><FileText size={16} /></span>
        <div className="min-w-0 flex-1"><strong>{f.original_name}</strong><div className={meta}>
          {courses.find((c) => c.id === r.course)?.name ?? "Class-wide"} · {size(f.size_bytes)}</div></div>
        <button className={plain} aria-label={`Download ${f.original_name}`}
          onClick={() => getFileUrl(room, f.id).then((x) => location.assign(x.url))
            .catch((e) => alert(e.message))}><Download size={16} /></button>
      </li>)))}</ul>
  );
}
