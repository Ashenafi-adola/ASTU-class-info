"use client";
import Form from "@/components/ui/form";
import { useAuth } from "@/context/auth-context";
import { postAuth } from "@/libs/auth/submit";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function SigninForm() {
  const router = useRouter();
  const { user } = useAuth();
  useEffect(() => {
    if (user) router.replace("/dashboard");
  }, [router, user]);

  if (user) return null;

  return (
    <Form submit="Sign in"
      fields={[
        { name: "email", label: "University email", type: "email" },
        { name: "password", label: "Password", type: "password" },
      ]}
      onSubmit={async ({ email, password }) => {
        const res = await postAuth("/api/auth/login", { email: email.trim(), password });
        if (!res.ok) throw new Error(res.detail ?? "Unable to sign in. Please try again.");
        router.replace("/dashboard");
        router.refresh(); // re-reads the user in the root layout
        return new Promise<never>(() => {}); // keep the spinner until the dashboard replaces this page
      }} />
  );
}
