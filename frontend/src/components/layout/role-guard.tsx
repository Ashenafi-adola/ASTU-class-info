"use client";
import { empty, meta } from "@/components/ui/styles";
import { useRoom } from "@/hooks/use-classes";
import type { Role } from "@/libs/types";

// Display only: the backend enforces permissions.
export default function RoleGuard({ allow, children }: { allow: Role[]; children: React.ReactNode }) {
  const room = useRoom();
  if (!room) return <p className={meta}>Loading your class…</p>;
  return allow.includes(room.my_role) ? <>{children}</>
    : <p className={empty}>This page isn’t available for your role.</p>;
}
