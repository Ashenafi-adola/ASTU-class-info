"use client";
import { chip, empty, list, meta, note, panel } from "@/components/ui/styles";
import Paged from "@/components/search/paged";
import { useCourses } from "@/hooks/use-class-content";
import { useRoom } from "@/hooks/use-classes";
import { useSearch } from "@/hooks/use-search";
import { listAnnouncements, listResources, type Filters } from "@/libs/api";
import { downloadFile } from "@/libs/download";
import { Download } from "lucide-react";

export default function SearchResults({ filters }: { filters: Required<Filters> }) {
  const room = useRoom();
  const { courses: all } = useCourses(room?.id);
  const { courses, news, files } = useSearch(room?.id, filters);
  const error = courses.error ?? news.error ?? files.error;
  const nothing = <p className={empty}>Nothing found. Try fewer words or another course.</p>;

  return (
    <>
      <h1>Search</h1>
      {/* A plain GET form: the filters live in the address, so results can be bookmarked. */}
      <form action="/search" className={`${panel} mb-6 flex flex-wrap items-end gap-3`}>
        <label className="grid flex-1 gap-1 max-[40rem]:basis-full">Words
          <input name="q" type="search" defaultValue={filters.q} />
        </label>
        <label className="grid gap-1 max-[40rem]:basis-full">Course
          <select name="course" key={all.length} defaultValue={filters.course}>
            <option value="">All courses</option>
            {all.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
          </select>
        </label>
        <label className="grid gap-1 max-[40rem]:basis-full">Resource type
          <select name="category" defaultValue={filters.category}>
            <option value="">All types</option>
            {["lecture", "assignment", "reference", "other"].map((c) => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}
          </select>
        </label>
        <button className="max-[40rem]:w-full">Search</button>
      </form>
      <p role="alert" className={note}>{error}</p>

      <h2>Courses</h2>
      {courses.data?.length ? <ul className={list}>{courses.data.map((c) => (
        <li key={c.id}><strong>{c.code}: {c.name}</strong>
          <div className={meta}>{c.lecturer_name ?? "No lecturer yet"}</div></li>
      ))}</ul> : nothing}

      <h2 className="mt-6">Announcements</h2>
      {room && <Paged key={`news:${JSON.stringify(filters)}`} first={news.data}
        load={(page) => listAnnouncements(room.id, { q: filters.q, course: filters.course, page })}
        render={(a) => <><strong>{a.title}</strong><p>{a.content}</p>
          <div className={meta}>{a.author_name}</div></>} />}

      <h2 className="mt-6">Resources</h2>
      {room && <Paged key={`files:${JSON.stringify(filters)}`} first={files.data}
        load={(page) => listResources(room.id, { ...filters, page })}
        render={(r) => <><strong>{r.title}</strong><div className={`${meta} capitalize`}>{r.category}</div>
          {r.files.map((f) => (
            <button key={f.id} className={chip} onClick={() => downloadFile(room.id, f.id)}>
              <Download size={13} />{f.original_name}</button>
          ))}</>} />}
    </>
  );
}
