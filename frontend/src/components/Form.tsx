"use client";
import { FormEvent, useState } from "react";

type Field = { name: string; label: string; type?: string; optional?: boolean;
  options?: { id: string; name: string }[] };

export default function Form({ fields, submit, onSubmit }: {
  fields: Field[]; submit: string;
  onSubmit: (values: Record<string, string>, data: FormData) => Promise<string | void>;
}) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function handle(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setNote("");
    try {
      setNote((await onSubmit(Object.fromEntries(form) as Record<string, string>, form)) ?? "");
    } catch (err) {
      setNote((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handle}>
      {fields.map((f) => (
        <label key={f.name}>
          {f.label}
          {f.options ? (
            <select name={f.name} required>
              {f.options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          ) : f.type === "textarea" ? (
            <textarea name={f.name} rows={4} required />
          ) : (
            <input multiple={f.type === "file"} name={f.name} type={f.type ?? "text"} required={!f.optional} />
          )}
        </label>
      ))}
      <button disabled={busy}>{submit}</button>
      <p role="status">{note}</p>
    </form>
  );
}
