import Shell from "@/components/layout/AppShell";
import { AuthProvider } from "@/context/auth-context";
import { getCurrentUser } from "@/libs/auth/session";
import "@/styles/globals.css";

export const metadata = { title: "ASTU Class Info" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="en" suppressHydrationWarning>
      <head>

        <link rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" />
      </head>
      <body>
        <AuthProvider value={{ user: user }}>
          <Shell>{children}</Shell>
        </AuthProvider>
      </body>
    </html>
  );
}

