"use client";
import MessageBubble from "@/components/discussion/message-bubble";
import { chip, empty, icon, meta, note, quiet, tag } from "@/components/ui/styles";
import { useAuth } from "@/context/auth-context";
import { useDiscussion } from "@/hooks/use-discussion";
import type { Message } from "@/libs/types";
import { LoaderCircle, Paperclip, Send, X } from "lucide-react";
import { useParams } from "next/navigation";

export default function Discussion() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const me = user?.id;
  const { messages, text, setText, files, setFiles, online, error, busy, older, stream,
    send, attach, download, loadOlder, remove } = useDiscussion(id);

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
            <MessageBubble m={m} me={me} download={download} remove={remove} />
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
