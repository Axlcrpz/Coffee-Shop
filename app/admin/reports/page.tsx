import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { ReportsPanel } from "@/components/admin/ReportsPanel";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Reports" };

export default async function AdminReportsPage() {
  await requireStaff("MANAGER");
  return <ReportsPanel />;
}
