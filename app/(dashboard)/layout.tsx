import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { MockDataBanner } from "@/components/layout/mock-data-banner";
import { isAuthenticated } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function DashboardGroupLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAuthenticated())) {
    redirect("/login");
  }
  return (
    <DashboardShell>
      <MockDataBanner />
      {children}
    </DashboardShell>
  );
}
