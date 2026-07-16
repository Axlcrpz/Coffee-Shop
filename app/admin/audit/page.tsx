import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { getAuditLogs } from "@/lib/audit";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Audit log" };

export default async function AuditPage() {
  await requireStaff("OWNER");
  const logs = await getAuditLogs(200);

  return (
    <div className="p-6 sm:p-10">
      <h1 className="font-serif text-3xl font-semibold tracking-tightest text-espresso">Audit log</h1>
      <p className="mt-1 text-sm text-espresso/60">Recent admin activity ({logs.length}).</p>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-coffee/10">
        <table className="w-full text-sm">
          <thead className="bg-cream/60 text-left text-xs uppercase tracking-wider text-espresso/50">
            <tr>
              <th className="px-4 py-3 font-medium">When</th>
              <th className="px-4 py-3 font-medium">User</th>
              <th className="px-4 py-3 font-medium">Action</th>
              <th className="px-4 py-3 font-medium">Entity</th>
              <th className="px-4 py-3 font-medium">Summary</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="border-t border-coffee/10">
                <td className="whitespace-nowrap px-4 py-3 text-espresso/60">
                  {l.createdAt.toLocaleString()}
                </td>
                <td className="px-4 py-3 text-espresso/80">{l.userEmail}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-cream px-2 py-0.5 text-xs">{l.action}</span>
                </td>
                <td className="px-4 py-3 text-espresso/60">{l.entityType}</td>
                <td className="px-4 py-3 text-espresso/80">{l.summary}</td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-espresso/50">
                  No activity yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
