"use client";
import { useEffect, useState } from "react";
import Form from "@/components/ui/Form";
import { api } from "@/libs/http";

export default function ResetPassword() {
  const [link, setLink] = useState<{ uid: string; token: string } | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const uid = q.get("uid"), token = q.get("token");
    if (uid && token) setLink({ uid, token });
  }, []);

  return (
    <>
      <h1>Reset your password</h1>
      {link ? (
        <Form key="confirm" submit="Change password"
          fields={[{ name: "password", label: "New password", type: "password" }]}
          onSubmit={async (v) => (await api<{ detail: string }>(
            "accounts/password-reset/confirm/", { ...link, ...v })).detail} />
      ) : (
        <Form key="request" submit="Send reset link"
          fields={[{ name: "email", label: "University email", type: "email" }]}
          onSubmit={async (v) => (await api<{ detail: string }>(
            "accounts/password-reset/", v)).detail} />
      )}
    </>
  );
}
