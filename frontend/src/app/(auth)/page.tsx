import SigninForm from "@/components/auth/signin-form";
import { meta } from "@/components/ui/styles";
import Link from "next/link";

export default function Login() {
  return (
    <>
      <p className="m-0 mb-1 text-[10px] font-bold tracking-[.12em] text-teal">WELCOME TO ASTU</p>
      <h1>Log in to your account</h1>
      <p className={meta}>Use your university account to access your academic workspace.</p>
      <SigninForm />
      <p className="mt-2 mb-0 text-right font-bold"><Link href="/reset-password">Forgot password?</Link></p>
      <p className="text-center text-muted">New to Campus Class Info? <Link href="/register">Create an account</Link></p>
    </>
  );
}
