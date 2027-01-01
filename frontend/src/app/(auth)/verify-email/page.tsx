"use client";
import Link from "next/link";
import Form from "@/components/ui/form";
import { verifyEmail } from "@/libs/api";

export default function VerifyEmail() {
  return (
    <>
      <h1>Verify your email</h1>
      <Form fields={[]} submit="Verify my email" onSubmit={async () => {
        const token = new URLSearchParams(location.search).get("token");
        return (await verifyEmail(token ?? "")).detail;
      }} />
      <p>Go Back <Link href="/">Log in</Link></p>
    </>
  );
}
