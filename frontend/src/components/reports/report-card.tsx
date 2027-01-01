import { danger, meta, panel, quiet, row, tag } from "@/components/ui/styles";
import type { Report } from "@/libs/types";

type Props = { report: Report; actions: [action: string, label: string][];
  onAction: (action: string) => void; children?: React.ReactNode };

export default function ReportCard({ report, actions, onAction, children }: Props) {
  return (
    <li className={`${panel} mb-3 list-none`}>
      <div className={row}><strong>{report.target_label}</strong>
        <span className={`${tag} bg-soft`}>{report.target_type} · {report.status}</span></div>
      <div className={meta}>{report.reason} · {new Date(report.created_at).toLocaleDateString("en-GB")}</div>
      {report.details && <p>{report.details}</p>}
      {report.context?.map((m) => (
        <p key={m.id} className={m.reported ? "font-bold" : meta}>{m.sender_name}: {m.content}</p>
      ))}
      {children}
      <div className="mt-3 flex flex-wrap gap-2">
        {actions.map(([action, label]) => (
          <button key={action} className={["delete", "suspend", "deactivate"].includes(action) ? danger : quiet} onClick={() => onAction(action)}>{label}</button>
        ))}
      </div>
    </li>
  );
}
