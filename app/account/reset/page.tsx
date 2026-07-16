import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { ResetForm } from "./ResetForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Set a new password" };

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: { token?: string };
}) {
  const token = searchParams.token ?? "";

  return (
    <main className="ambient-canvas grid min-h-screen place-items-center py-16">
      <Container className="max-w-md">
        <div className="rounded-3xl border border-coffee/10 bg-ivory/80 p-8 shadow-soft backdrop-blur-xl">
          <p className="text-center font-serif text-2xl font-semibold tracking-tightest text-espresso">
            Set a new password
          </p>
          {token ? (
            <>
              <p className="mb-6 text-center text-sm text-espresso/60">
                Choose a strong password you don&apos;t use elsewhere.
              </p>
              <ResetForm token={token} />
            </>
          ) : (
            <div className="mt-4 text-center">
              <p className="text-sm text-espresso/70">
                This reset link is missing or invalid. Please request a new one.
              </p>
              <Link
                href="/account/forgot"
                className="mt-4 inline-block text-coffee underline-offset-4 hover:underline"
              >
                Request a reset link
              </Link>
            </div>
          )}
        </div>
      </Container>
    </main>
  );
}
