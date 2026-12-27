"use client";
import { chip, empty, list, meta, note, panel } from "@/components/ui/styles";
import { useCourses } from "@/hooks/use-class-content";
import { useRoom } from "@/hooks/use-classes";
import { useSearch } from "@/hooks/use-search";
import type { Filters } from "@/libs/api";
import { downloadFile } from "@/libs/download";
import { Download } from "lucide-react";

export default function SearchResults({ filters }: { filters: Required<Filters> }) {
  const room = useRoom();
  const { courses: all } = useCourses(room?.id);
  const { courses, news, files } = useSearch(room?.id, filters);
  const error = courses.error ?? news.error ?? files.error;
  const nothing = <p className={empty}>Nothing found.</p>;

  return (
    <>
      <h1>Search</h1>
      {/* A plain GET form: the filters live in the address, so results can be bookmarked. */}
      <form action="/search" className={`${panel} mb-6 flex flex-wrap items-end gap-3`}>
        <label className="grid flex-1 gap-1">Words
          <input name="q" type="search" defaultValue={filters.q} />
        </label>
        <label className="grid gap-1">Course
          <select name="course" key={all.length} defaultValue={filters.course}>
            <option value="">All courses</option>
            {all.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
          </select>
        </label>
        <label className="grid gap-1">Resource type
          <select name="category" defaultValue={filters.category}>
            <option value="">All types</option>
            {["lecture", "assignment", "reference", "other"].map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <button>Search</button>
      </form>
      <p role="alert" className={note}>{error}</p>

      <h2>Courses</h2>
      {courses.data?.length ? <ul className={list}>{courses.data.map((c) => (
        <li key={c.id}><strong>{c.code}: {c.name}</strong>
          <div className={meta}>{c.lecturer_name ?? "No lecturer yet"}</div></li>
      ))}</ul> : nothing}

      <h2>Announcements</h2>
      {news.data?.results.length ? <ul className={list}>{news.data.results.map((a) => (
        <li key={a.id}><strong>{a.title}</strong><p>{a.content}</p>
          <div className={meta}>{a.author_name}</div></li>
      ))}</ul> : nothing}

      <h2>Resources</h2>
      {room && files.data?.results.length ? <ul className={list}>{files.data.results.map((r) => (
        <li key={r.id}><strong>{r.title}</strong><div className={meta}>{r.category}</div>
          {r.files.map((f) => (
            <button key={f.id} className={chip} onClick={() => downloadFile(room.id, f.id)}>
              <Download size={13} />{f.original_name}</button>
          ))}
        </li>
      ))}</ul> : nothing}
    </>
  );
}
