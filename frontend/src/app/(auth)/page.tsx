"use client";
import { meta } from "@/components/ui/styles";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Form from "@/components/ui/Form";
import { login } from "@/services/accounts";

export default function Login() {
  const router = useRouter();
  return (
    <>
      <p className="m-0 mb-1 text-[10px] font-bold tracking-[.12em] text-teal">WELCOME TO ASTU</p>
      <h1>Log in to your account</h1>
      <p className={meta}>Use your university account to access your academic workspace.</p>
      <Form submit="Log in"
        fields={[{ name: "email", label: "University email", type: "email", placeholder: "name@astu.edu.et" },
                 { name: "password", label: "Password", type: "password", placeholder: "Enter your password" }]}
        onSubmit={async (v) => {
          await login(v);
          router.push("/dashboard");
        }} />
      <p className="mt-2 mb-0 text-right font-bold"><Link href="/reset-password">Forgot password?</Link></p>
      <p className="text-center text-muted">New to Campus Class Info? <Link href="/register">Create an account</Link></p>
    </>
  );
}
