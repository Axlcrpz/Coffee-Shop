import { getCurrentUser, roleAtLeast } from "@/lib/auth";
import { parseRange, salesCsv } from "@/lib/reports";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || !roleAtLeast(user.role, "MANAGER")) {
    return new Response("Unauthorized", { status: 401 });
  }
  const csv = await salesCsv(parseRange(new URL(req.url)));
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="daily-sales-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
