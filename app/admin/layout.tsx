import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { logout } from "@/app/login/actions";
import { AdminNav } from "@/components/admin/AdminNav";
import { ToastProvider } from "@/components/admin/Toast";

// Every /admin/* route requires an authenticated staff member (Node runtime).
export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireStaff();

  return (
    <ToastProvider>
      <div className="flex min-h-screen bg-ivory">
        {/* Sidebar (desktop) */}
        <aside className="hidden w-60 shrink-0 flex-col border-r border-coffee/10 bg-cream/40 p-5 md:flex">
          <Link
            href="/"
            className="font-serif text-lg font-semibold tracking-tightest text-espresso"
          >
            BREW<span className="text-coffee">from</span>HOME
          </Link>
          <p className="mb-6 text-[11px] uppercase tracking-widestplus text-coffee/70">Admin</p>
          <AdminNav role={user.role} />
          <div className="mt-auto border-t border-coffee/10 pt-4">
            <p className="text-sm text-espresso">{user.name}</p>
            <p className="text-[11px] uppercase tracking-wider text-coffee/70">{user.role}</p>
            <div className="mt-3 flex flex-col gap-1.5">
              <Link
                href="/admin/account"
                className="text-sm text-espresso/60 transition-colors hover:text-espresso"
              >
                Account &amp; password
              </Link>
              <form action={logout}>
                <button className="text-sm text-espresso/60 transition-colors hover:text-espresso">
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top bar (mobile) */}
          <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-coffee/10 bg-ivory/85 px-4 py-3 backdrop-blur-xl md:hidden">
            <Link href="/admin" className="font-serif text-base font-semibold text-espresso">
              BfH Admin
            </Link>
            <div className="flex items-center gap-3">
              <Link href="/admin/account" className="text-sm text-espresso/60">
                Account
              </Link>
              <form action={logout}>
                <button className="text-sm text-espresso/60">Sign out</button>
              </form>
            </div>
          </header>
          <div className="border-b border-coffee/10 px-3 py-2 md:hidden">
            <AdminNav role={user.role} variant="bar" />
          </div>

          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </div>
    </ToastProvider>
  );
}
