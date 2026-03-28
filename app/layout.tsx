import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/theme-provider";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "GitHub Org Radar",
  description: "Internal dashboard for GitHub organization repositories",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} min-h-screen bg-slate-50 font-sans antialiased dark:bg-slate-950`}>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
