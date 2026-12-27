import AdminReports from "@/components/reports/admin-reports";
import { getCurrentUser } from "@/libs/auth/session";
import { notFound } from "next/navigation";

export default async function System() {
  // Display only: Django checks every administrator request itself.
  if (!(await getCurrentUser())?.is_staff) notFound();
  return <AdminReports />;
}
