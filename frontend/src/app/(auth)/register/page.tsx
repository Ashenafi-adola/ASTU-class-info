"use client";
import { meta } from "@/components/ui/styles";
import Form from "@/components/ui/Form";
import { register } from "@/services/accounts";

export default function Register() {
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
        onSubmit={async ({ first_name, last_name, ...v }) => (await register(
          { ...v, full_name: `${first_name} ${last_name}` })).detail} />
      <p className="text-center text-muted">Already have an account? <a href="/">Log in</a></p>
    </>
  );
}
