"use client";
import { list, meta, note, quiet, row } from "@/components/ui/styles";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/libs/http";
import { useRoom } from "@/hooks/useRoom";

type Member = { id: string; full_name: string; role: string; status: string };

export default function Members() {
  const room = useRoom();
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if (room) await api<Member[]>(`classes/${room.id}/members/`).then(setMembers)
      .catch((e) => setError(e.message));
  }, [room]);
  useEffect(() => { load(); }, [load]);

  function act(m: Member, action: string) {
    if (!confirm(`${action} ${m.full_name}?`)) return;
    setError("");
    api(`classes/${room!.id}/members/${m.id}/${action}/`, {}).then(load)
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
            <div><strong>{m.full_name}</strong><div className={meta}>{m.role}, {m.status}</div></div>
            {m.role === "student" && (
              <div className={row}>
                {m.status === "active" ? <>
                  <button className={quiet} onClick={() => act(m, "promote")}>Make rep</button>
                  <button className={quiet} onClick={() => act(m, "suspend")}>Suspend</button>
                  <button className={quiet} onClick={() => act(m, "remove")}>Remove</button>
                </> : <button className={quiet} onClick={() => act(m, "reactivate")}>Restore</button>}
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
