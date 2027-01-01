"use client";
import { empty, list, note, quiet } from "@/components/ui/styles";
import type { Page } from "@/libs/types";
import { useState } from "react";

/** A result list that fetches further pages on request. Give it a key that changes with the filters. */
export default function Paged<T extends { id: string }>({ first, load, render }: {
  first?: Page<T>; load: (page: number) => Promise<Page<T>>; render: (item: T) => React.ReactNode;
}) {
  const [extra, setExtra] = useState<Page<T>[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!first) return <p className={note}>Searching…</p>;
  const items = [first, ...extra].flatMap((p) => p.results);
  if (!items.length) return <p className={empty}>Nothing here yet.</p>;
  const more = (extra.at(-1) ?? first).next;

  return (
    <>
      <ul className={list}>{items.map((item) => <li key={item.id}>{render(item)}</li>)}</ul>
      <p role="alert" className={note}>{error}</p>
      {more && <button className={quiet} disabled={busy} onClick={() => {
        setBusy(true);
        setError("");
        load(extra.length + 2).then((p) => setExtra([...extra, p]))
          .catch((e) => setError(e.message)).finally(() => setBusy(false));
      }}>{busy ? "Loading…" : "Show more"}</button>}
    </>
  );
}
