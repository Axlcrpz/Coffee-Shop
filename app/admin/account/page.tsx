import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { ChangePasswordForm } from "@/components/admin/ChangePasswordForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await requireStaff();

  return (
    <div className="max-w-md p-6 sm:p-10">
      <h1 className="font-serif text-3xl font-semibold tracking-tightest text-espresso">Account</h1>
      <p className="mt-1 text-sm text-espresso/60">
        Signed in as <span className="text-espresso">{user.email}</span> · {user.role}
      </p>
      <ChangePasswordForm />
    </div>
  );
}
