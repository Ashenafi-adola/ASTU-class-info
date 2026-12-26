import { empty, ico, list, meta, plain } from "@/components/ui/styles";
import { Download, FileText } from "lucide-react";
import type { Course, Resource } from "@/libs/types";

const size = (n: number) => n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`;

export default function ResourceList({ items, courses, onDownload }:
  { items: Resource[]; courses: Course[]; onDownload: (file: string) => void }) {
  if (!items.length) return <p className={empty}>No files yet.</p>;
  return (
    <ul className={list}>{items.flatMap((r) => r.files.map((f) => (
      <li key={f.id} className="flex items-center gap-3">
        <span className={`${ico} bg-soft text-accent`}><FileText size={16} /></span>
        <div className="min-w-0 flex-1"><strong>{f.original_name}</strong><div className={meta}>
          {courses.find((c) => c.id === r.course)?.name ?? "Class-wide"} · {size(f.size_bytes)}</div></div>
        <button className={plain} aria-label={`Download ${f.original_name}`} title="Download" onClick={() => onDownload(f.id)}>
          <Download size={16} />
        </button>
      </li>)))}</ul>
  );
}
