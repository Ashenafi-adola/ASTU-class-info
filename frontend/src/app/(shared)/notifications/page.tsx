"use client";
import { empty, list, meta, note, panel, row, tag } from "@/components/ui/styles";
import { useEffect, useState } from "react";
import { api } from "@/libs/http";
import type { Page } from "@/types";

type Note = { id: string; message: string; is_read: boolean; created_at: string };

export default function Notifications() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [error, setError] = useState("");
  const fail = (e: Error) => setError(e.message);
  const load = () => api<Page<Note>>("notifications/").then((p) => setNotes(p.results)).catch(fail);
  useEffect(() => { load(); }, []);

  return (
    <>
      <div className={row}>
        <h1>Notifications</h1>
        <button onClick={() => api("notifications/read/", {}).then(load).catch(fail)}>
          Mark all as read
        </button>
      </div>
      <p role="alert" className={note}>{error}</p>
      <div className={`${panel} ${row}`}>
        <span>Get class updates on Telegram.</span>
        <button onClick={() => api<{ url: string }>("notifications/telegram/", {})
          .then((r) => location.assign(r.url)).catch(fail)}>Connect Telegram</button>
      </div>
      <br />
      {notes.length ? <ul className={list}>{notes.map((n) => (
        <li key={n.id} className={row}>
          <div><strong>{n.message}</strong>
            <div className={meta}>{new Date(n.created_at).toLocaleString()}</div></div>
          {!n.is_read && <span className={`${tag} bg-soft`}>Unread</span>}
        </li>
      ))}</ul> : <p className={empty}>Nothing new yet.</p>}
    </>
  );
}
