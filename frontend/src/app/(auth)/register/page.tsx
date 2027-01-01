"use client";
import { meta } from "@/components/ui/styles";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Form from "@/components/ui/form";
import { register } from "@/libs/api";
import type { UserRegistrationData } from "@/libs/types";

export default function Register() {
  const router = useRouter();

  return (
    <>
      <p className="m-0 mb-1 text-[10px] font-bold tracking-[.12em] text-teal">GET STARTED</p>
      <h1>Create your account</h1>
      <p className={meta}>Use your ASTU email, then join your class with its code.</p>
      <Form submit="Create account" 
        fields={[
          { name: "first_name", label: "First name" },
          { name: "last_name", label: "Last name" },
          { name: "email", label: "University email", type: "email" },
          { name: "student_id", label: "Student ID (students only)", optional: true },
          { name: "password", label: "Password", type: "password" },
          { name: "password_confirm", label: "Confirm password", type: "password" },
        ]}
        onSubmit={async ({ password_confirm, ...v }) => {
          if (v.password !== password_confirm) throw new Error("Passwords do not match.");
          const response = await register(v as UserRegistrationData);
          router.replace("/verify-email");
          return response.detail;
        }} />
      <p className="text-center text-muted">Already have an account? <Link href="/">Log in</Link></p>
    </>
  );
}
