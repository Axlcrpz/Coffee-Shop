import { requireStaff } from "@/lib/auth";
import { getAdminPaymentMethods, getPaymentsForReview } from "@/lib/payments";
import { PaymentManager } from "@/components/admin/PaymentManager";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const user = await requireStaff("MANAGER");
  const [methods, payments] = await Promise.all([
    getAdminPaymentMethods(),
    getPaymentsForReview(),
  ]);
  return <PaymentManager role={user.role} methods={methods} payments={payments} />;
}
