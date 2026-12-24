"use client";
import Form from "@/components/Form";
import { api } from "@/lib/api";

export default function Register() {
  return (
    <>
      <h1>Create an account</h1>
      <Form submit="Create account"
        fields={[
          { name: "first_name", label: "First name" },
          { name: "last_name", label: "Last name" },
          { name: "email", label: "University email", type: "email" },
          { name: "student_id", label: "Student ID (students only)", optional: true },
          { name: "password", label: "Password", type: "password" },
          { name: "password_confirm", label: "Confirm password", type: "password" },
        ]}
        onSubmit={async ({ first_name, last_name, ...v }) => (await api<{ detail: string }>(
          "accounts/register/", { ...v, full_name: `${first_name} ${last_name}` })).detail} />
      <p><a href="/">Already have an account? Log in</a></p>
    </>
  );
}
