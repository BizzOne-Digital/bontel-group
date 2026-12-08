import { AdminHeader, AdminPagination, Empty, th, td } from "@/components/admin/ui";
import { listAuditLog } from "@/services/admin";

export const metadata = { title: "Audit Log" };

export default async function AuditPage({ searchParams }: PageProps<"/admin/audit">) {
  const sp = await searchParams;
  const r = await listAuditLog(Number(sp.page) || 1);
  return (
    <>
      <AdminHeader title="Audit Log" description="Sensitive admin actions (logins, product, price, stock, order, content and upload changes)." />
      {r.items.length === 0 ? <Empty>No activity recorded yet.</Empty> : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-surface"><tr><th className={th}>When</th><th className={th}>Who</th><th className={th}>Action</th><th className={th}>Details</th></tr></thead>
            <tbody>{r.items.map((a) => (
              <tr key={a._id} className="border-t border-line">
                <td className={`${td} whitespace-nowrap`}>{new Date(a.createdAt).toLocaleString("en-CA")}</td>
                <td className={td}>{a.actorEmail ?? "system"}</td>
                <td className={`${td} font-mono text-xs`}>{a.action}</td>
                <td className={`${td} max-w-md truncate font-mono text-xs text-muted`}>{a.entity ? `${a.entity} ${a.entityId ?? ""} ` : ""}{a.details ? JSON.stringify(a.details) : ""}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <AdminPagination page={r.page} pages={r.pages} baseHref={(p) => `/admin/audit?page=${p}`} />
    </>
  );
}
