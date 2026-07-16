"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentCustomer } from "@/lib/customer-auth";

export type ReviewInput = { rating: number; body: string };

type Result = { ok: true } | { ok: false; error: string };

// Members only — created unapproved; a manager moderates before it shows. The
// author name comes from the verified account, not client input.
export async function submitReview(input: ReviewInput): Promise<Result> {
  const customer = await getCurrentCustomer();
  if (!customer) return { ok: false, error: "Please sign in to leave a review." };

  const body = input.body?.trim();
  const rating = Math.floor(Number(input.rating));

  if (!body) return { ok: false, error: "Please write a short review." };
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: "Please choose a 1–5 star rating." };
  }

  await prisma.review.create({
    data: {
      authorName: customer.name.slice(0, 80),
      body: body.slice(0, 1000),
      rating,
      isApproved: false,
    },
  });
  revalidatePath("/admin/reviews");
  return { ok: true };
}
