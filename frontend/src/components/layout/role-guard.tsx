"use client";
import { empty, meta } from "@/components/ui/styles";
import { pickRoom, useClasses } from "@/hooks/use-classes";
import type { Role } from "@/libs/types";
import Link from "next/link";

// Display only: the backend enforces permissions.
export default function RoleGuard({ allow, children }: { allow: Role[]; children: React.ReactNode }) {
  const { classes, loading, error } = useClasses();
  if (loading) return <p className={meta}>Loading your class…</p>;
  if (error) return <p className={empty}>{error}</p>;
  if (!classes.length) return <p className={empty}><Link href="/classes">Join or create a class</Link> first.</p>;
  return allow.includes(pickRoom(classes).my_role) ? <>{children}</>
    : <p className={empty}>This page isn’t available for your role.</p>;
}
