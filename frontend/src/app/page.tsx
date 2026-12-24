"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Form from "@/components/Form";
import { api } from "@/lib/api";

export default function Login() {
  const router = useRouter();
  return (
    <>
      <h1>Log in to your account</h1>
      <Form submit="Log in"
        fields={[{ name: "email", label: "University email", type: "email" },
                 { name: "password", label: "Password", type: "password" }]}
        onSubmit={async (v) => {
          const t = await api<{ access: string; refresh: string }>("accounts/login/", v);
          sessionStorage.setItem("access", t.access);
          sessionStorage.setItem("refresh", t.refresh);
          router.push("/dashboard");
        }} />
      <p><Link href="/register">Create an account</Link></p>
      <p><Link href="/reset-password">Reset your password</Link></p>
    </>
  );
}
