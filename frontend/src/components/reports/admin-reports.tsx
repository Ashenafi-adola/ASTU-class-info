"use client";
import { ask } from "@/libs/dialog";
import ReportCard from "@/components/reports/report-card";
import { empty, list, meta, note, quiet, row } from "@/components/ui/styles";
import { useAdminReports } from "@/hooks/use-reports";
import { appointRepresentative, getReport, reviewReport } from "@/libs/api";
import type { Report } from "@/libs/types";
import { useState } from "react";

const MESSAGE: [string, string][] = [["delete", "Delete message"], ["dismiss", "Dismiss"], ["warn", "Warn"]];
const OTHER: [string, string][] = [["dismiss", "Dismiss"], ["warn", "Warn"], ["suspend", "Suspend"],
  ["deactivate", "Deactivate"]];

export default function AdminReports() {
  const { open, closed, classes } = useAdminReports();
  const [contexts, setContexts] = useState<Record<string, Report["context"]>>({});
  const [failed, setFailed] = useState("");
  const fail = (e: Error) => setFailed(e.message);
  const error = failed || open.error || closed.error || classes.error;

  const act = async (id: string, action: string) => {
    const label = `${action[0].toUpperCase()}${action.slice(1)}`;
    if (!await ask({ title: `${label} this report?`, action: label, danger: action !== "dismiss" })) return;
    reviewReport(id, action).catch(fail);
  };
  // Asked for on purpose: every look at a conversation is written to the activity log.
  const show = (id: string) => getReport(id)
    .then((r) => setContexts((c) => ({ ...c, [id]: r.context }))).catch(fail);

  return (
    <>
      <h1>Administration</h1>
      <p role="alert" className={note}>{error}</p>
      <h2>Open reports</h2>
      {open.data?.count === 0 && <p className={empty}>No reports waiting.</p>}
      <ul className="p-0">{open.data?.results.map((r) => (
        <ReportCard key={r.id} report={{ ...r, context: contexts[r.id] }} onAction={(a) => act(r.id, a)}
          actions={r.target_type === "message" ? MESSAGE : OTHER}>
          {r.target_type === "message" && r.status === "escalated" && !contexts[r.id] && (
            <button className={quiet} onClick={() => show(r.id)}>Show reported message</button>
          )}
        </ReportCard>
      ))}</ul>
      {!!closed.data?.count && <>
        <h2>Suspended or deactivated</h2>
        <ul className="p-0">{closed.data.results.map((r) => (
          <ReportCard key={r.id} report={r} actions={[["restore", "Restore"]]} onAction={(a) => act(r.id, a)} />
        ))}</ul>
      </>}
      {!!classes.data?.length && <>
        <h2>Classes without a representative</h2>
        <ul className={list}>{classes.data.map((c) => (
          <li key={c.id}>
            <strong>{c.name}</strong>
            {!c.candidates.length && <div className={meta}>No eligible member yet.</div>}
            {c.candidates.map((m) => (
              <div key={m.id} className={row}><span>{m.full_name}</span>
                <button className={quiet} onClick={() => {
                  ask({ title: `Appoint ${m.full_name}?`, message: `They become a representative of ${c.name}.`, action: "Appoint" })
                    .then((yes) => yes ? appointRepresentative(c.id, m.id) : undefined).catch(fail);
                }}>Appoint</button></div>
            ))}
          </li>
        ))}</ul>
      </>}
    </>
  );
}
