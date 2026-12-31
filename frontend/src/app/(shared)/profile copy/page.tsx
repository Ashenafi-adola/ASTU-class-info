"use client";
import Form from "@/components/ui/form";
import { meta, panel, split } from "@/components/ui/styles";
import { useAuth } from "@/context/auth-context";
import { updateProfile, uploadPicture } from "@/libs/api";
import { CircleUserRound } from "lucide-react";
import { useRouter } from "next/navigation";

export default function Profile() {
  const { user } = useAuth();
  const router = useRouter();
  if (!user) return null;

  return (
    <>
      <h1>Your profile</h1>
      <p className={meta}>{user.email}{user.student_id ? ` · Student ID ${user.student_id}` : ""}</p>
      <div className={split}>
        <section className={`${panel} mb-6`}>
          <h2>Name</h2>
          <p className={meta}>Now: {[user.first_name, user.last_name].filter(Boolean).join(" ")}</p>
          <Form submit="Save name"
            fields={[
              { name: "first_name", label: "First name", value: user.first_name },
              { name: "last_name", label: "Last name", value: user.last_name ?? "", optional: true },
            ]}
            onSubmit={async (v) => {
              await updateProfile(v);
              router.refresh(); // re-reads the user, so the header updates
              return "Name saved.";
            }} />
        </section>
        <section className={`${panel} mb-6`}>
          <h2>Picture</h2>
          {user.picture_url
            // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
            ? <img src={user.picture_url} alt="Your profile picture" className="mb-3 size-24 rounded-full object-cover" />
            : <CircleUserRound size={96} className="mb-3 text-muted" aria-hidden />}
          <Form submit="Upload picture"
            fields={[{ name: "picture", label: "JPG, PNG or WEBP, up to 10 MB", type: "file" }]}
            onSubmit={async (_, data) => {
              await uploadPicture(data);
              router.refresh();
              return "Picture saved.";
            }} />
        </section>
      </div>
    </>
  );
}
