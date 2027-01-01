"use client";
import MessageBubble from "@/components/discussion/message-bubble";
import { chip, empty, icon, meta, note, quiet } from "@/components/ui/styles";
import { useAuth } from "@/context/auth-context";
import { useClasses } from "@/hooks/use-classes";
import { useDiscussion } from "@/hooks/use-discussion";
import type { Message } from "@/libs/types";
import { LoaderCircle, Paperclip, Send, X } from "lucide-react";
import { useParams } from "next/navigation";
import { useState } from "react";

export default function Discussion() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [openId, setOpenId] = useState<string | null>(null);
  const me = user?.id;
  const { classes } = useClasses();
  const room = classes.find((c) => c.id === id);
  const { edit, messages, text, setText, files, setFiles, online, error, busy, older, stream,
    send, attach, download, loadOlder, remove } = useDiscussion(id);

  const day = (m: Message) => new Date(m.created_at).toDateString();
  const dayLabel = (m: Message) => {
    const today = new Date();
    const yesterday = new Date(today.getTime() - 86_400_000);
    return day(m) === today.toDateString() ? "Today" : day(m) === yesterday.toDateString() ? "Yesterday"
      : new Date(m.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  };
  // A new run starts with another sender, another day or a five-minute pause.
  const starts = (m: Message, before?: Message) => !before || before.sender !== m.sender
    || day(before) !== day(m) || Date.parse(m.created_at) - Date.parse(before.created_at) > 300_000;

  return (
    <div className="flex h-[calc(100dvh-8.5rem)] flex-col overflow-hidden rounded-[18px] border border-line bg-panel">
      <div className="flex items-center justify-between gap-4 border-b border-line px-[1.1rem] py-[.8rem]">
        <div><strong>{room ? `${room.name} · Section ${room.section}` : "Class discussion"}</strong>
          <div className={meta}>Students and representatives only</div></div>
        <span className="flex items-center gap-1.5 text-[.8rem] text-muted">
          <span className={`size-2 rounded-full ${online ? "bg-mark text-green-400" : "bg-muted"}`} />{online ? "Online" : "Offline"}</span>
      </div>
      <div className="flex flex-1 flex-col overflow-y-auto bg-bg px-3 py-4 sm:px-5" ref={stream}>
        {older > 0 && <button className={`${quiet} self-center`} onClick={loadOlder}>Load older messages</button>}
        {!messages.length && <p className={empty}>No messages yet. Say hello.</p>}
        {messages.map((m, i) => (
          <div key={m.id} className="contents">
            {(i === 0 || day(messages[i - 1]) !== day(m)) && <span className="mt-4 self-center rounded-full bg-soft px-3 py-1 text-[.72rem] font-semibold text-muted">{dayLabel(m)}</span>}
            <MessageBubble open={openId === m.id} setOpen={(open: boolean) => setOpenId(open ? m.id : null)} m={m} first={starts(m, messages[i - 1])} mine={m.sender === me}
              moderator={room?.my_role === "representative"} download={download} remove={remove} edit={edit} />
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
          <button className={`${icon} border-navy! bg-navy! text-white!`} aria-label="Send" disabled={busy} aria-busy={busy}>{busy ? <LoaderCircle size={18} className="animate-spin" /> : <Send size={18} />}</button>
        </div>
      </form>
    </div>
  );
}
