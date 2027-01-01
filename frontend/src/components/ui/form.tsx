"use client";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { FormEvent, useState } from "react";
import { note as muted } from "./styles";

type Field = { name: string; label: string; type?: string; optional?: boolean; placeholder?: string; value?: string;
  options?: { id: string; name: string }[] };

export default function Form({ fields, submit, onSubmit }: {
  fields: Field[]; submit: string;
  onSubmit: (values: Record<string, string>, data: FormData) => Promise<string | void>;
}) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [show, setShow] = useState(false);

  async function handle(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const element = e.currentTarget; // React clears currentTarget after an await
    const form = new FormData(element);
    setBusy(true);
    setNote("");
    setFailed(false);
    try {
      setNote((await onSubmit(Object.fromEntries(form) as Record<string, string>, form)) ?? "");
      element.reset(); // only after success, so a failed attempt keeps what was typed
      setShow(false);
    } catch (err) {
      setFailed(true);
      setNote((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form method="post" className="grid gap-[.8rem]" onSubmit={handle}>
      {fields.map((f) => (
        <label key={f.name} className="grid gap-1 text-[.9rem] font-semibold">
          {f.label}
          {f.options ? (
            <select name={f.name} required>
              {f.options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          ) : f.type === "textarea" ? (
            <textarea name={f.name} defaultValue={f.value} rows={4} required={!f.optional} />
          ) : f.type === "password" ? (
            <span className="relative">
              <input name={f.name} type={show ? "text" : "password"} placeholder={f.placeholder} required />
              <button type="button" className="absolute top-1/2 right-1.5 w-auto -translate-y-1/2 border-0 bg-transparent p-1 text-muted" aria-label="Show password" onClick={() => setShow(!show)}>
                {show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
            </span>
          ) : (
            <input defaultValue={f.value} placeholder={f.placeholder} multiple={f.type === "file" && f.name === "files"} name={f.name} type={f.type ?? "text"} required={!f.optional} />
          )}
        </label>
      ))}
      <button disabled={busy} aria-busy={busy} className="inline-flex items-center justify-center gap-2">
        {busy && <LoaderCircle size={16} className="animate-spin" aria-hidden />}
        {submit}
      </button>
      <p role="status" className={failed ? "m-0 text-red-600 empty:hidden dark:text-red-400" : muted}>{note}</p>
    </form>
  );
}
