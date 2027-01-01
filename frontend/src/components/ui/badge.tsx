/** Small red counter that sits on the corner of an icon. */
export default function Badge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span aria-hidden className="absolute -top-2 -right-2 grid h-4 min-w-4 place-items-center rounded-full bg-red-600 px-1 text-[10px] leading-none font-bold text-white">
      {count > 99 ? "99+" : count}</span>
  );
}
