import { empty, ico, meta, panel } from "@/components/ui/styles";
import { ArrowRight, Code, Database, Network } from "lucide-react";
import Link from "next/link";
import type { Course } from "@/libs/types";

const ICONS = [Code, Database, Network];

export default function CourseCards({ courses, href }: { courses: Course[]; href: string }) {
  if (!courses.length) return <p className={empty}>No courses yet.</p>;
  return (
    <div className="mb-6 grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3 max-[40rem]:grid-cols-1">{courses.map((c, i) => { const Icon = ICONS[i % 3]; return (
      <div className={`${panel} p-4!`} key={c.id}>
        <div className="flex justify-between text-[11px] font-bold text-muted"><span className={`${ico} ${i % 3 === 1 ? "bg-tealbg text-teal" : "bg-soft text-accent"}`}><Icon size={16} /></span>{c.code}</div>
        <b className="mt-2.5 mb-0.5 block text-[15px]">{c.name}</b><span className={meta}>{c.lecturer_name ?? "No lecturer yet"}</span>
        <Link href={`${href}/courses/${c.id}`} className="mt-3.5 block border-t border-line pt-2.5 text-[12px] font-bold no-underline">Open course <ArrowRight size={13} /></Link>
      </div>); })}</div>
  );
}
