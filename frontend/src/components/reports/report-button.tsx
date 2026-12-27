"use client";
import Form from "@/components/ui/form";
import { chip, panel } from "@/components/ui/styles";
import { createReport } from "@/libs/api";
import { Flag } from "lucide-react";
import { useState } from "react";

const REASONS = ["Spam", "Harassment or abuse", "Inappropriate content", "Impersonation", "Other"]
  .map((name) => ({ id: name, name }));

type Props = { type: "class" | "account" | "message"; id: string; label: string };

export default function ReportButton({ type, id, label }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" className={chip} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Flag size={13} />{open ? "Close" : label}
      </button>
      {open && (
        <div className={`${panel} mt-2 text-ink`}>
          <Form submit="Send report"
            fields={[{ name: "reason", label: "Reason", options: REASONS },
              { name: "details", label: "Details (optional)", type: "textarea", optional: true }]}
            onSubmit={async (v) => {
              await createReport({ ...v, target_type: type, target_id: id });
              return "Report sent.";
            }} />
        </div>
      )}
    </div>
  );
}
