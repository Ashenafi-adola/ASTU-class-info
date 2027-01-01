"use client";
import { ask } from "@/libs/dialog";
import ReportCard from "@/components/reports/report-card";
import { empty, note } from "@/components/ui/styles";
import { useRoom } from "@/hooks/use-classes";
import { useClassReports } from "@/hooks/use-reports";
import { reviewReport } from "@/libs/api";
import { useState } from "react";

export default function ClassReports() {
  const room = useRoom();
  const { data, error } = useClassReports(room?.id);
  const [failed, setFailed] = useState("");

  const act = async (id: string, action: string) => {
    const label = `${action[0].toUpperCase()}${action.slice(1)}`;
    if (!await ask({ title: `${label} this report?`, action: label, danger: action === "delete" })) return;
    reviewReport(id, action).catch((e) => setFailed(e.message));
  };

  return (
    <>
      <h1>Message reports</h1>
      <p role="alert" className={note}>{failed || error}</p>
      {data?.length === 0 && <p className={empty}>No reports waiting.</p>}
      <ul className="p-0">{data?.map((r) => (
        <ReportCard key={r.id} report={r} onAction={(a) => act(r.id, a)}
          actions={[["delete", "Delete message"], ["dismiss", "Dismiss"], ["escalate", "Send to administrator"]]} />
      ))}</ul>
    </>
  );
}
