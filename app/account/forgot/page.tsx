import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ForgotForm } from "./ForgotForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <main className="ambient-canvas grid min-h-screen place-items-center py-16">
      <Container className="max-w-md">
        <Link
          href="/account/login"
          className="inline-flex items-center gap-2 text-sm text-espresso/60 transition-colors hover:text-espresso"
        >
          <ArrowLeft size={16} /> Back to sign in
        </Link>
        <div className="mt-6 rounded-3xl border border-coffee/10 bg-ivory/80 p-8 shadow-soft backdrop-blur-xl">
          <p className="text-center font-serif text-2xl font-semibold tracking-tightest text-espresso">
            Forgot your password?
          </p>
          <p className="mb-6 text-center text-sm text-espresso/60">
            Enter your email and we&apos;ll send you a reset link.
          </p>
          <ForgotForm />
        </div>
      </Container>
    </main>
  );
}
