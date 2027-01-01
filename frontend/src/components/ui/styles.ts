// Class lists used in more than one place.
const surface = "border border-line bg-panel rounded-[14px] shadow-[0_1px_3px_#10203a12]";

export const panel = `${surface} p-5`;
export const list = `${surface} overflow-hidden [&>li]:border-t [&>li]:border-line [&>li:first-child]:border-t-0 [&>li]:px-[1.1rem] [&>li]:py-[.9rem] [&>li]:wrap-anywhere [&_p]:mt-[.35rem] [&_p]:mb-0 [&_p]:whitespace-pre-wrap`;
export const row = "flex flex-wrap items-center justify-between gap-2";
export const split = "grid grid-cols-[minmax(0,1fr)_20rem] items-start gap-6 max-[48rem]:grid-cols-[minmax(0,1fr)]";
export const meta = "text-[.875rem] text-muted";
export const tag = "rounded px-2 py-[.1rem] text-[11px] font-bold uppercase";
export const empty = "rounded-[10px] border border-dashed border-line p-6 text-muted";
export const note = "m-0 text-muted empty:hidden";
export const quiet = "bg-transparent text-accent";
export const plain = "grid border-0 bg-transparent p-0 text-ink";
export const icon = "inline-grid size-10 flex-none place-items-center rounded-full border border-line bg-transparent p-0 text-ink focus-within:outline-3 focus-within:outline-mark";
export const ico = "grid size-[34px] flex-none place-items-center rounded-lg";
export const chip = "mt-1 mr-1 inline-flex max-w-full items-center gap-[.35rem] rounded-lg border-0 bg-[#8883] px-[.6rem] py-1 text-[.8rem] text-inherit";
/** Outlined red, for actions that remove something. */
export const danger = "border-red-600/60 bg-transparent text-red-600 dark:text-red-400";
