import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { Container } from "@/components/ui/Container";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Staff login" };

export default async function LoginPage() {
  // Fresh install with no staff yet → send the admin to first-time setup.
  const userCount = await prisma.user.count();
  if (userCount === 0) redirect("/setup");

  const user = await getCurrentUser();
  if (user) redirect("/admin/orders");

  return (
    <main className="ambient-canvas grid min-h-screen place-items-center py-16">
      <Container className="max-w-md">
        <div className="rounded-3xl border border-coffee/10 bg-ivory/80 p-8 shadow-soft backdrop-blur-xl sm:p-10">
          <div className="text-center">
            <p className="font-serif text-2xl font-semibold tracking-tightest text-espresso">
              BREW<span className="text-coffee">from</span>HOME
            </p>
            <p className="mt-1 text-xs uppercase tracking-widestplus text-coffee/70">
              Staff login
            </p>
          </div>
          <div className="mt-8">
            <LoginForm />
          </div>
        </div>
      </Container>
    </main>
  );
}
