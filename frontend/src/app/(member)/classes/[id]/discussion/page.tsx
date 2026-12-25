"use client";
import { chip, empty, icon, meta, note, quiet, tag } from "@/components/ui/styles";
import { FileText, Paperclip, Send, Trash2, X } from "lucide-react";
import { useParams } from "next/navigation";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { api, API, token } from "@/libs/http";
import type { Page } from "@/types";

type Message = { id: string; sender: string; sender_name: string; content: string;
  is_deleted: boolean; created_at: string; attachments: { id: string; name: string }[] };

// Adds or replaces by id, oldest first.
const merge = (list: Message[], incoming: Message[]) =>
  [...new Map([...list, ...incoming].map((m) => [m.id, m])).values()]
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));

export default function Discussion() {
  const { id } = useParams<{ id: string }>();
  const base = `discussions/${id}`;
  const [messages, setMessages] = useState<Message[]>([]);
  const [me, setMe] = useState("");
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [online, setOnline] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [older, setOlder] = useState(0);
  const stream = useRef<HTMLDivElement>(null);
  const fail = useCallback((e: Error) => setError(e.message), []);
  const lastId = messages.at(-1)?.id;

  useEffect(() => { stream.current?.scrollTo(0, stream.current.scrollHeight); }, [lastId]);

  useEffect(() => {
    let ws: WebSocket | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let closed = false;
    api<{ id: string }>("accounts/me/").then((u) => setMe(u.id)).catch(fail);
    async function connect() {
      try {
        const page = await api<Page<Message> & { next: string | null }>(`${base}/messages/`);
        if (closed) return;
        setMessages((list) => merge(list, page.results));
        setOlder((n) => n || (page.next ? 2 : 0));
        ws = new WebSocket(`${API.replace(/^http/, "ws")}/ws/classes/${id}/`, ["bearer", token()]);
        ws.onopen = () => setOnline(true);
        ws.onmessage = (e) => {
          const data = JSON.parse(e.data);
          if (data.message) setMessages((list) => merge(list, [data.message]));
        };
        ws.onclose = (e) => {
          setOnline(false);
          if (!closed && e.code !== 4403) timer = setTimeout(connect, 3000);
        };
      } catch (e) { fail(e as Error); }
    }
    connect();
    return () => { closed = true; clearTimeout(timer); ws?.close(); };
  }, [id, base, fail]);

  async function send(e?: FormEvent) {
    e?.preventDefault();
    if (busy || (!text.trim() && !files.length)) return;
    setBusy(true);
    setError("");
    const data = new FormData();
    data.set("content", text);
    files.forEach((f) => data.append("files", f));
    try {
      const message = await api<Message>(`${base}/messages/`, data);
      setMessages((list) => merge(list, [message]));
      setText("");
      setFiles([]);
    } catch (err) { fail(err as Error); }
    setBusy(false);
  }

  function attach(chosen: File[]) {
    const next = [...files, ...chosen];
    if (next.length > 5 || next.some((f) => f.size > 10 * 1024 * 1024))
      return setError("Up to 5 files, 10 MB each.");
    setError("");
    setFiles(next);
  }

  const download = (file: string) => api<{ url: string }>(`${base}/attachments/${file}/url/`)
    .then((r) => location.assign(r.url)).catch(fail);

  const loadOlder = () => api<Page<Message> & { next: string | null }>(`${base}/messages/?page=${older}`)
    .then((p) => { setMessages((list) => merge(list, p.results)); setOlder(p.next ? older + 1 : -1); })
    .catch(fail);

  function remove(m: Message) {
    if (!confirm("Delete this message?")) return;
    api(`${base}/messages/${m.id}/`, undefined, "DELETE")
      .then(() => setMessages((list) => merge(list, [{ ...m, is_deleted: true }]))).catch(fail);
  }

  const day = (m: Message) => new Date(m.created_at).toDateString();

  return (
    <div className="flex h-[calc(100dvh-8.5rem)] flex-col overflow-hidden rounded-[18px] border border-line bg-panel">
      <div className="flex items-center justify-between gap-4 border-b border-line px-[1.1rem] py-[.8rem]">
        <div><strong>Class discussion</strong><div className={meta}>Students and representatives only</div></div>
        <span className={`${tag} bg-soft`}>{online ? "Connected" : "Offline"}</span>
      </div>
      <div className="flex flex-1 flex-col gap-[.35rem] overflow-y-auto bg-bg p-4" ref={stream}>
        {older > 0 && <button className={`${quiet} my-[.6rem] self-center`} onClick={loadOlder}>Load older messages</button>}
        {!messages.length && <p className={empty}>No messages yet. Say hello.</p>}
        {messages.map((m, i) => (
          <div key={m.id} className="contents">
            {(i === 0 || day(messages[i - 1]) !== day(m)) && <span className={`${tag} my-[.6rem] self-center bg-soft`}>{day(m)}</span>}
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
                {m.sender === me && !m.is_deleted && (
                  <button className={chip} aria-label="Delete message" onClick={() => remove(m)}><Trash2 size={13} /></button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      <form className="border-t border-line p-[.7rem]" onSubmit={send}>
        <p role="alert" className={note}>{error}</p>
        {files.map((f, i) => (
          <button type="button" className={chip} key={i}
            onClick={() => setFiles(files.filter((_, n) => n !== i))}>{f.name}<X size={13} /></button>
        ))}
        <div className="flex items-end gap-2">
          <label className={icon} title="Attach files">
            <Paperclip size={18} />
            <input className="absolute size-px p-0 opacity-0" type="file" multiple aria-label="Attach files"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png,.webp,.txt"
              onChange={(e) => { attach([...(e.target.files ?? [])]); e.target.value = ""; }} />
          </label>
          <textarea className="max-h-32 resize-none rounded-[20px]" rows={1} placeholder="Write a message" aria-label="Message" maxLength={4000}
            value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); }
            }} />
          <button className={`${icon} border-navy! bg-navy! text-white!`} aria-label="Send" disabled={busy}><Send size={18} /></button>
        </div>
      </form>
    </div>
  );
}
