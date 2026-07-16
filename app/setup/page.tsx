import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/Container";
import { SetupForm } from "./SetupForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "First-time setup" };

export default async function SetupPage() {
  // Setup is a one-time, first-run flow. Once any staff account exists, this
  // page is closed and visitors are sent to the normal login.
  const userCount = await prisma.user.count();
  if (userCount > 0) redirect("/login");

  return (
    <main className="ambient-canvas grid min-h-screen place-items-center py-16">
      <Container className="max-w-md">
        <div className="rounded-3xl border border-coffee/10 bg-ivory/80 p-8 shadow-soft backdrop-blur-xl sm:p-10">
          <div className="text-center">
            <p className="font-serif text-2xl font-semibold tracking-tightest text-espresso">
              BREW<span className="text-coffee">from</span>HOME
            </p>
            <p className="mt-1 text-xs uppercase tracking-widestplus text-coffee/70">First-time setup</p>
            <p className="mt-4 text-sm text-espresso/70">
              Create the Owner account to finish installing your café. This screen appears only once —
              there are no default credentials.
            </p>
          </div>
          <div className="mt-8">
            <SetupForm />
          </div>
        </div>
      </Container>
    </main>
  );
}
