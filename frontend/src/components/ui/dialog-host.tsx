"use client";
import { getDialog, subscribeDialog } from "@/libs/dialog";
import { Info, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore } from "react";

export default function DialogHost() {
  const dialog = useSyncExternalStore(subscribeDialog, getDialog, () => null);
  const box = useRef<HTMLDialogElement>(null);

  // showModal keeps keyboard focus inside and lets Escape close it.
  useEffect(() => {
    if (dialog && !box.current?.open) box.current?.showModal();
    if (!dialog && box.current?.open) box.current.close();
  }, [dialog]);

  const Icon = dialog?.danger ? TriangleAlert : Info;
  return (
    <dialog ref={box} aria-labelledby="dialog-title"
      onCancel={(e) => { e.preventDefault(); dialog?.close(false); }}
      onClick={(e) => { if (e.target === box.current) dialog?.close(false); }}
      className="m-auto w-[min(92vw,24rem)] rounded-2xl border border-line bg-panel p-0 text-ink shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-[2px]">
      {dialog && (
        <div className="p-6 text-center">
          <span className={`mx-auto mb-3 grid size-12 place-items-center rounded-full ${dialog.danger ? "bg-red-600/10 text-red-600 dark:text-red-400" : "bg-soft text-accent"}`}>
            <Icon size={24} aria-hidden /></span>
          <h2 id="dialog-title" className="m-0 text-[18px]">{dialog.title}</h2>
          {dialog.message && <p className="mt-2 mb-0 text-[14px] text-muted">{dialog.message}</p>}
          <div className="mt-6 flex gap-3">
            {!dialog.notice && <button type="button" autoFocus onClick={() => dialog.close(false)}
              className="flex-1 rounded-lg border border-line bg-transparent py-2.5 font-semibold text-ink">Cancel</button>}
            <button type="button" onClick={() => dialog.close(true)}
              className={`flex-1 rounded-lg border-0 py-2.5 font-semibold text-white ${dialog.danger ? "bg-red-600" : "bg-navy"}`}>
              {dialog.action ?? "OK"}</button>
          </div>
        </div>
      )}
    </dialog>
  );
}
