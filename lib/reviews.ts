import type { Review } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type PublicReview = { id: string; authorName: string; rating: number; body: string };

export type ReviewView = {
  id: string;
  authorName: string;
  rating: number;
  body: string;
  createdAt: string;
  isApproved: boolean;
  isHidden: boolean;
};

function toView(r: Review): ReviewView {
  return {
    id: r.id,
    authorName: r.authorName,
    rating: r.rating,
    body: r.body,
    createdAt: r.createdAt.toISOString(),
    isApproved: r.isApproved,
    isHidden: r.isHidden,
  };
}

export async function getApprovedReviews(limit = 6): Promise<PublicReview[]> {
  try {
    const rows = await prisma.review.findMany({
      where: { isApproved: true, isHidden: false },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    return rows.map((r) => ({ id: r.id, authorName: r.authorName, rating: r.rating, body: r.body }));
  } catch {
    return [];
  }
}

export async function getReviewStats(): Promise<{ average: number; count: number }> {
  try {
    const agg = await prisma.review.aggregate({
      where: { isApproved: true, isHidden: false },
      _avg: { rating: true },
      _count: true,
    });
    return {
      average: agg._avg.rating ? Math.round(agg._avg.rating * 10) / 10 : 0,
      count: agg._count,
    };
  } catch {
    return { average: 0, count: 0 };
  }
}

export async function getAllReviews(): Promise<ReviewView[]> {
  const rows = await prisma.review.findMany({
    orderBy: [{ isApproved: "asc" }, { createdAt: "desc" }],
  });
  return rows.map(toView);
}
