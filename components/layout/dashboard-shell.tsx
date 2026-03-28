"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { Button } from "@/components/ui/button";
import { useTheme } from "next-themes";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-50">
      <div className="flex min-h-screen">
        <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 md:block">
          <div className="flex h-14 items-center border-b border-slate-200 px-4 dark:border-slate-800">
            <Link href="/dashboard" className="text-sm font-semibold tracking-tight">
              GitHub Org Radar
            </Link>
          </div>
          <SidebarNav />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
            <div className="flex items-center gap-2 md:hidden">
              <Link href="/dashboard" className="text-sm font-semibold">
                Org Radar
              </Link>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              >
                {theme === "dark" ? "Light" : "Dark"}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => logout()}>
                Sign out
              </Button>
            </div>
          </header>
          <main className="flex-1 p-4 md:p-8">{children}</main>
        </div>
      </div>
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 p-2 md:hidden dark:border-slate-800 dark:bg-slate-950/95">
        <nav className="flex justify-around text-xs">
          <Link className="px-2 py-1" href="/dashboard">
            Home
          </Link>
          <Link className="px-2 py-1" href="/repositories">
            Repos
          </Link>
          <Link className="px-2 py-1" href="/scans">
            Scans
          </Link>
          <Link className="px-2 py-1" href="/settings">
            Settings
          </Link>
        </nav>
      </div>
    </div>
  );
}
