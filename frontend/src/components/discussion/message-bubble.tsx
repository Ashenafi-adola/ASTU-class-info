"use client";
import ReportButton from "@/components/reports/report-button";
import { chip, tag } from "@/components/ui/styles";
import type { Message } from "@/libs/types";
import { Check, Copy, Ellipsis, FileImage, FileSpreadsheet, FileText, Pencil, Trash2, X } from "lucide-react";
import { useState } from "react";

const COLORS = ["#0f766e", "#7c3aed", "#b45309", "#be185d", "#1d4ed8", "#4d7c0f"];
const colorOf = (id: string) => COLORS[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length];
const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("");
const iconFor = (name: string) => /\.(png|jpe?g|webp)$/i.test(name) ? FileImage
  : /\.(xlsx?|csv)$/i.test(name) ? FileSpreadsheet : FileText;

/** Web addresses become links; everything else stays plain text. */
const linked = (text: string) => text.split(/(https?:\/\/[^\s]+)/g).map((part, i) => i % 2
  ? <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-inherit">{part}</a>
  : part);

type Props = {
  m: Message;
  /** Whether this message's options are showing; the page keeps only one open. */
  open: boolean;
  setOpen: (open: boolean) => void;
  /** First of a run by the same person: shows the name and picture. */
  first: boolean;
  mine: boolean;
  moderator: boolean;
  download: (file: string) => void;
  remove: (m: Message) => void;
  edit: (m: Message, content: string) => Promise<void>;
};

export default function MessageBubble({ open, setOpen, m, first, mine, moderator, download, remove, edit }: Props) {
  const [broken, setBroken] = useState<string | null>();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const time = new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const edited = !!m.updated_at && Date.parse(m.updated_at) - Date.parse(m.created_at) > 100;

  const save = () => {
    if (!draft?.trim()) return;
    edit(m, draft).then(() => { setDraft(null); setError(""); }).catch((e) => setError(e.message));
  };

  return (
    <div className={`group flex gap-2 ${mine ? "flex-row-reverse" : ""} ${first ? "mt-3" : "mt-[2px]"}`}>
      {!mine && <span aria-hidden className={`grid size-9 flex-none place-items-center overflow-hidden rounded-full text-[.75rem] font-bold text-white ${first ? "" : "invisible"}`}
        style={{ background: colorOf(m.sender) }}>
        {m.sender_picture && m.sender_picture !== broken
          // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
          ? <img src={m.sender_picture} alt="" className="size-full object-cover" onError={() => setBroken(m.sender_picture)} />
          : initials(m.sender_name)}
      </span>}
      <div className={`flex min-w-0 max-w-[min(78%,36rem)] flex-col ${mine ? "items-end" : "items-start"}`}>
        {!mine && first && (
          <div className="mb-1 flex items-center gap-2 px-1 text-[.8rem] font-bold">
            {m.sender_name}
            {m.sender_is_rep && <span className={`${tag} bg-tealbg text-teal`}>Representative</span>}
          </div>
        )}
        <div className={`flex items-center gap-1 ${mine ? "flex-row-reverse" : ""}`}>
          <div className={`min-w-0 rounded-[18px] px-3.5 py-2 wrap-anywhere ${mine
            ? `bg-navy text-white ${first ? "rounded-tr-md" : ""}`
            : `border border-line bg-panel ${first ? "rounded-tl-md" : ""}`}`}>
            {m.is_deleted ? <em className="opacity-60">Message deleted</em>
              : draft !== null ? (
                <div className="w-[min(60vw,24rem)]">
                  <textarea aria-label="Edit message" rows={3} maxLength={4000} value={draft} autoFocus
                    onChange={(e) => setDraft(e.target.value)} />
                  <button type="button" className={chip} onClick={save}><Check size={13} />Save</button>
                  <button type="button" className={chip} onClick={() => setDraft(null)}><X size={13} />Cancel</button>
                  <p role="alert" className="m-0 text-[.8rem] empty:hidden">{error}</p>
                </div>
              ) : <>
                {m.attachments.map((a) => {
                  const Icon = iconFor(a.name);
                  return (
                    <button key={a.id} type="button" onClick={() => download(a.id)}
                      className={`mb-1 flex w-full max-w-[18rem] items-center gap-2 rounded-xl border-0 px-2.5 py-2 text-left text-inherit ${mine ? "bg-white/15" : "bg-soft"}`}>
                      <Icon size={22} className="flex-none" />
                      <span className="min-w-0">
                        <span className="block truncate text-[.85rem]">{a.name}</span>
                        <span className="block text-[.7rem] font-normal opacity-70">{a.name.split(".").pop()?.toUpperCase()} file</span>
                      </span>
                    </button>
                  );
                })}
                <span className="whitespace-pre-wrap">{linked(m.content)}</span>
              </>}
            <span className="float-right mt-1.5 ml-3 text-[.75rem] leading-none opacity-60">
              {edited && !m.is_deleted ? "edited · " : ""}{time}</span>
          </div>
          {!m.is_deleted && draft === null && (
            <button type="button" aria-label="Message options" aria-expanded={open} onClick={() => setOpen(!open)}
              className="flex-none rounded-full border-0 bg-transparent p-1 text-muted opacity-0 group-hover:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 pointer-coarse:opacity-100">
              <Ellipsis size={18} /></button>
          )}
        </div>
        {open && !m.is_deleted && draft === null && (
          <div className={`flex flex-wrap items-start gap-1 ${mine ? "justify-end" : ""}`}>
            {m.content && <button type="button" className={chip}
              onClick={() => navigator.clipboard.writeText(m.content).then(() => setCopied(true))}>
              <Copy size={13} />{copied ? "Copied" : "Copy"}</button>}
            {mine && <button type="button" className={chip}
              onClick={() => { setDraft(m.content); setOpen(false); }}><Pencil size={13} />Edit</button>}
            {(mine || moderator) && <button type="button" className={chip} onClick={() => remove(m)}>
              <Trash2 size={13} />Delete</button>}
            {!mine && <>
              <ReportButton type="message" id={m.id} label="Report message" />
              <ReportButton type="account" id={m.sender} label="Report sender" />
            </>}
          </div>
        )}
      </div>
    </div>
  );
}
