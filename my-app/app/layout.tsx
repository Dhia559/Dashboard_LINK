import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";
import { ThemedToaster } from "@/components/layout/ThemeToggle";
import { TooltipProvider } from "@/components/ui/tooltip";
import { THEME_SCRIPT } from "@/lib/theme-script";

const sans = Geist({ subsets: ["latin"], variable: "--font-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: { default: "LINK Admin", template: "%s | LINK Admin" },
  description: "Administration panel for the LINK social app.",
};

// Root layout: wraps every page. It stays a Server Component; the
// interactive parts (shell, toasts) are Client Components inside it.
// The theme script adds the `dark` class before paint when dark mode is on;
// suppressHydrationWarning tells React that class is expected to differ.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="bg-shell antialiased">
        <TooltipProvider>
          <AppShell>{children}</AppShell>
        </TooltipProvider>
        <ThemedToaster />
      </body>
    </html>
  );
}
