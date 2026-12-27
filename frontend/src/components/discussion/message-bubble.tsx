import { chip } from "@/components/ui/styles";
import ReportButton from "@/components/reports/report-button";
import type { Message } from "@/libs/types";
import { FileText, Trash2 } from "lucide-react";

type Props = { m: Message; me?: string; download: (file: string) => void; remove: (m: Message) => void };

export default function MessageBubble({ m, me, download, remove }: Props) {
  return (
            <div className={`flex max-w-[min(80%,34rem)] items-end gap-[.55rem] ${m.sender === me ? "flex-row-reverse self-end" : ""}`}>
              {m.sender !== me && <span className="grid size-8 flex-none place-items-center rounded-full bg-mark font-bold text-white">{m.sender_name.charAt(0)}</span>}
              <div className={`min-w-0 border px-[.85rem] py-[.55rem] wrap-anywhere whitespace-pre-wrap ${m.sender === me
                ? "rounded-[16px_16px_4px_16px] border-navy bg-navy text-white" : "rounded-[16px_16px_16px_4px] border-line bg-panel"}`}>
                {m.sender !== me && <small className="block text-[.72rem] opacity-70"><b>{m.sender_name}</b></small>}
                {m.is_deleted ? <em>Message deleted</em> : m.content}
                <div>{!m.is_deleted && m.attachments.map((a) => (
                  <button key={a.id} className={chip} onClick={() => download(a.id)}><FileText size={14} />{a.name}</button>
                ))}</div>
                <small className="block text-[.72rem] opacity-70">{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small>
                {m.sender !== me && !m.is_deleted && <>
                  <ReportButton type="message" id={m.id} label="Report message" />
                  <ReportButton type="account" id={m.sender} label="Report sender" />
                </>}
                {m.sender === me && !m.is_deleted && (
                  <button className={chip} aria-label="Delete message" onClick={() => remove(m)}><Trash2 size={13} /></button>
                )}
              </div>
            </div>
  );
}
