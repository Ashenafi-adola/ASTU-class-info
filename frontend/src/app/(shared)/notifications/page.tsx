"use client";
import { empty, list, meta, note, panel, row, tag } from "@/components/ui/styles";
import { useState } from "react";
import { useNotifications } from "@/hooks/use-notifications";
import { connectTelegram, markNotificationsRead } from "@/libs/api";

export default function Notifications() {
  const { notes, error: loadError } = useNotifications();
  const [actionError, setError] = useState("");
  const error = actionError || loadError;
  const fail = (e: Error) => setError(e.message);

  return (
    <>
      <div className={row}>
        <h1>Notifications</h1>
        <button onClick={() => markNotificationsRead().catch(fail)}>
          Mark all as read
        </button>
      </div>
      <p role="alert" className={note}>{error}</p>
      <div className={`${panel} ${row}`}>
        <span>Get class updates on Telegram.</span>
        <button onClick={() => connectTelegram()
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
