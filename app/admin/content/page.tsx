import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { getSiteContent } from "@/lib/site-content";
import { ContentForm } from "@/components/admin/ContentForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Website content" };

export default async function AdminContentPage() {
  await requireStaff("MANAGER");
  const content = await getSiteContent();
  return <ContentForm initial={content} />;
}
