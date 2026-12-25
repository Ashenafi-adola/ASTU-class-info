"use client";
import Link from "next/link";
import Form from "@/components/ui/Form";
import { api } from "@/libs/http";

export default function VerifyEmail() {
  return (
    <>
      <h1>Verify your email</h1>
      <Form fields={[]} submit="Verify my email" onSubmit={async () => {
        const token = new URLSearchParams(location.search).get("token");
        return (await api<{ detail: string }>("accounts/verify-email/", { token })).detail;
      }} />
      <p><Link href="/">Log in</Link></p>
    </>
  );
}
