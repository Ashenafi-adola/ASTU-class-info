"use client";
import { ask } from "@/libs/dialog";
import Form from "@/components/ui/form";
import { chip } from "@/components/ui/styles";
import { deleteContent, editContent } from "@/libs/api";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

type Props = { kind: "announcements" | "resources"; room: string; id: string; title: string;
  body?: string; onError: (message: string) => void };

/** Edit and delete for the person allowed to publish this post (FR-38). */
export default function PostActions({ kind, room, id, title, body, onError }: Props) {
  const [editing, setEditing] = useState(false);
  return (
    <div>
      <button type="button" className={chip} aria-expanded={editing} onClick={() => setEditing(!editing)}>
        <Pencil size={13} />{editing ? "Cancel" : "Edit"}</button>
      <button type="button" className={chip} onClick={() => {
        ask({ title: "Delete this post?", message: `“${title}” will be removed for everyone.`, action: "Delete", danger: true })
          .then((yes) => yes ? deleteContent(kind, room, id) : undefined).catch((e) => onError(e.message));
      }}><Trash2 size={13} />Delete</button>
      {editing && (
        <div className="mt-3">
          <Form submit="Save changes"
            fields={[{ name: "title", label: "Title", value: title },
              ...(body === undefined ? [] : [{ name: "content", label: "Message", type: "textarea", value: body }])]}
            onSubmit={async (v) => {
              await editContent(kind, room, id, v);
              setEditing(false);
            }} />
        </div>
      )}
    </div>
  );
}
