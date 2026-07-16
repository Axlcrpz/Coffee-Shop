import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { getAllReviews } from "@/lib/reviews";
import { ReviewModerator } from "@/components/admin/ReviewModerator";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Reviews" };

export default async function AdminReviewsPage() {
  await requireStaff("MANAGER");
  const reviews = await getAllReviews();
  return <ReviewModerator reviews={reviews} />;
}
