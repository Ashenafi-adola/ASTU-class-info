export type Page<T> = { count: number; next: string | null; results: T[] };
export type Role = "student" | "representative" | "lecturer";
export type Classroom = { id: string; name: string; section: string; academic_year: string;
  semester: number; status: string; my_role: Role };
export type Course = { id: string; code: string; name: string; lecturer: string | null;
  lecturer_name: string | null };
export type Announcement = { id: string; title: string; content: string; course: string | null;
  author_name: string; created_at: string };
export type Resource = { id: string; title: string; category: string; course: string | null;
  files: { id: string; original_name: string; size_bytes: number }[] };
export type Department = { id: string; name: string };
export type Member = { id: string; user: string; full_name: string; role: string; status: string };
export type Notice = { id: string; message: string; is_read: boolean; created_at: string };
export type Report = { id: string; target_type: "class" | "account" | "message"; target_id: string;
  target_label: string; reason: string; details: string; status: string; created_at: string;
  context?: { id: string; sender_name: string; content: string; reported: boolean }[] };
export type Unrepresented = { id: string; name: string; status: string;
  candidates: { id: string; full_name: string }[] };
export type Message = { id: string; sender: string; sender_name: string; sender_is_rep?: boolean;
  sender_picture?: string | null; updated_at?: string; content: string;
  is_deleted: boolean; created_at: string; attachments: { id: string; name: string }[] };

export type FieldErrors = Record<string, string[]>;

export type UserRegistrationData = {
  first_name: string; last_name: string; email: string; password: string; student_id?: string;
};

/** A failed call from our Next.js server to the Django auth endpoints. */
export class AuthApiError extends Error {
  status: number;
  detail: string;
  code?: string;
  fieldErrors: FieldErrors = {};

  constructor(status: number, body: Record<string, unknown>) {
    const detail = typeof body.detail === "string" ? body.detail : "Request failed.";
    super(detail);
    this.name = "AuthApiError";
    this.status = status;
    this.detail = detail;
    if (typeof body.code === "string") this.code = body.code;
    for (const [key, value] of Object.entries(body))
      if (Array.isArray(value)) this.fieldErrors[key] = value.map(String);
  }
}
