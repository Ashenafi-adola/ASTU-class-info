import Shell from "@/components/layout/app-shell";
import DialogHost from "@/components/ui/dialog-host";
import { AuthProvider } from "@/context/auth-context";
import { ThemeProvider } from "@/context/theme-context";
import { headers } from "next/headers";
import { getCurrentUser } from "@/libs/auth/session";
import "@/styles/globals.css";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata = { title: "ASTU Class Info" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  // Set by proxy.ts; lets the theme script run under the CSP.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('theme')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}`,
          }}
        />
        <link rel="icon" href="/favicon.png" sizes="any" />
      </head>
      <body className={inter.className}>
        <AuthProvider value={{ user: user }}>
          <ThemeProvider>
            <Shell>{children}</Shell>
            <DialogHost />
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

