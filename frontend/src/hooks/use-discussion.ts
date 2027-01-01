"use client";

import { ask } from "@/libs/dialog";
import { deleteMessage, editMessage, getAttachmentUrl, listMessages, sendMessage } from "@/libs/api";
import { getAccessToken, socketUrl } from "@/libs/direct";
import type { Message } from "@/libs/types";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";

// Adds or replaces by id, oldest first.
const merge = (list: Message[], incoming: Message[]) =>
  [...new Map([...list, ...incoming].map((m) => [m.id, m])).values()]
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));

export function useDiscussion(id: string) {
  const [messages, setMessages] = useState<Message[]>([]);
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
    async function connect() {
      try {
        const page = await listMessages(id);
        if (closed) return;
        setMessages((list) => merge(list, page.results));
        setOlder((n) => n || (page.next ? 2 : 0));
        const token = await getAccessToken();
        if (closed) return;
        ws = new WebSocket(socketUrl(`/ws/classes/${id}/`), ["bearer", token]);
        ws.onopen = () => setOnline(true);
        ws.onmessage = (e) => {
          const data = JSON.parse(e.data);
          if (data.message) setMessages((list) => merge(list, [data.message]));
        };
        ws.onclose = (e) => {
          setOnline(false);
          if (!closed && e.code !== 4403) timer = setTimeout(connect, 3000);
        };
      } catch (e) {
        fail(e as Error);
        if (!closed) timer = setTimeout(connect, 3000);
      }
    }
    connect();
    return () => { closed = true; clearTimeout(timer); ws?.close(); };
  }, [id, fail]);

  async function send(e?: FormEvent) {
    e?.preventDefault();
    if (busy || (!text.trim() && !files.length)) return;
    setBusy(true);
    setError("");
    const data = new FormData();
    data.set("content", text);
    files.forEach((f) => data.append("files", f));
    try {
      const message = await sendMessage(id, data);
      setMessages((list) => merge(list, [message]));
      // Keep whatever was typed or attached while this one was on its way.
      setText((now) => (now === text ? "" : now));
      setFiles((now) => (now === files ? [] : now));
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

  const download = (file: string) => getAttachmentUrl(id, file)
    .then((r) => location.assign(r.url)).catch(fail);

  const loadOlder = () => listMessages(id, older)
    .then((p) => { setMessages((list) => merge(list, p.results)); setOlder(p.next ? older + 1 : -1); })
    .catch(fail);

  async function remove(m: Message) {
    if (!await ask({ title: "Delete this message?", message: "Everyone in the chat will see it as deleted.", action: "Delete", danger: true })) return;
    deleteMessage(id, m.id)
      .then(() => setMessages((list) => merge(list, [{ ...m, is_deleted: true }]))).catch(fail);
  }

  const edit = async (m: Message, body: string) => {
    const saved = await editMessage(id, m.id, body);
    setMessages((list) => merge(list, [saved]));
  };

  return { edit, messages, text, setText, files, setFiles, online, error, busy, older, stream,
    send, attach, download, loadOlder, remove };
}
