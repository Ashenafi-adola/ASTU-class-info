"use client";
import { useSyncExternalStore } from "react";
import Form from "@/components/ui/form";
import { confirmPasswordReset, requestPasswordReset } from "@/libs/api";
import Link from "next/link";

export default function ResetPassword() {
  // Empty on the server, the real query string once in the browser.
  const q = new URLSearchParams(useSyncExternalStore(() => () => {}, () => location.search, () => ""));
  const uid = q.get("uid"), token = q.get("token");
  const link = uid && token ? { uid, token } : null;

  return (
    <>
      <h1>Reset your password</h1>
      {link ? (
        <Form key="confirm" submit="Change password"
          fields={[{ name: "password", label: "New password", type: "password" }]}
          onSubmit={async (v) => (await confirmPasswordReset({ ...link, ...v })).detail} />
      ) : (
        <Form key="request" submit="Send reset link"
          fields={[{ name: "email", label: "University email", type: "email" }]}
          onSubmit={async (v) => (await requestPasswordReset(v)).detail} />
      )}
      <p className="text-center text-muted">Go Back to <Link href="/">Log in</Link></p>
    </>
  );
}
