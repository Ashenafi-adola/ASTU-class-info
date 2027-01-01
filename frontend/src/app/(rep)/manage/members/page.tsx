"use client";
import { ask } from "@/libs/dialog";
import { danger, list, meta, note, quiet, row } from "@/components/ui/styles";
import { useState } from "react";
import ReportButton from "@/components/reports/report-button";
import { useAuth } from "@/context/auth-context";
import { useMembers } from "@/hooks/use-class-content";
import { useRoom } from "@/hooks/use-classes";
import { memberAction } from "@/libs/api";
import type { Member } from "@/libs/types";

export default function Members() {
  const room = useRoom();
  const { user } = useAuth();
  const { members, error: loadError } = useMembers(room?.id);
  const [search, setSearch] = useState("");
  const [actionError, setError] = useState("");
  const error = actionError || loadError;

  async function act(m: Member, action: string) {
    const label = `${action[0].toUpperCase()}${action.slice(1)}`;
    const danger = action === "suspend" || action === "remove";
    if (!await ask({ title: `${label} ${m.full_name}?`, action: label, danger })) return;
    setError("");
    memberAction(room!.id, m.id, action)
      .catch((e) => setError(e.message));
  }

  return (
    <>
      <h1>Class roster</h1>
      <input placeholder="Search by name" aria-label="Search by name"
        value={search} onChange={(e) => setSearch(e.target.value)} />
      <p role="alert" className={note}>{error}</p>
      <ul className={list}>
        {members.filter((m) => m.full_name.toLowerCase().includes(search.toLowerCase())).map((m) => (
          <li key={m.id} className={row}>
            <div><strong>{m.full_name}</strong><div className={`${meta} capitalize`}>{m.role} · {m.status}</div>
              {m.user !== user?.id && <ReportButton type="account" id={m.user} label="Report account" />}</div>
            {m.role === "student" && (
              <div className={row}>
                {m.status === "active" ? <>
                  <button className={quiet} onClick={() => act(m, "promote")}>Make rep</button>
                  <button className={quiet} onClick={() => act(m, "suspend")}>Suspend</button>
                  <button className={danger} onClick={() => act(m, "remove")}>Remove</button>
                </> : m.status !== "left" && <button className={quiet} onClick={() => act(m, "reactivate")}>Restore</button>}
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
