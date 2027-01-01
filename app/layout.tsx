import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { themeScript } from "@/lib/theme";
import AppShell from "./_components/AppShell";
import ThemeWatcher from "./_components/ThemeWatcher";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Knowhence", template: "%s | Knowhence" },
  description:
    "Ask anything and see where every answer comes from. Knowhence searches the web and links each fact to its source.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The script below sets the theme class before React starts.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${jakarta.variable} ${geistMono.variable} font-sans`}>
        <ClerkProvider appearance={{ variables: { colorPrimary: "#4f2fe0" } }}>
          <ThemeWatcher />
          <AppShell>{children}</AppShell>
        </ClerkProvider>
      </body>
    </html>
  );
}
