import Link from "next/link";
import { AdminHeader, th, td } from "@/components/admin/ui";
import { MANAGED_PAGES } from "@/lib/defaults";
import { listPagesForAdmin } from "@/services/admin";
import { formatDate } from "@/utils";

export const metadata = { title: "Pages" };

export default async function PagesAdmin() {
  const stored = await listPagesForAdmin();
  const bySlug = new Map(stored.map((p) => [p.slug, p]));
  return (
    <>
      <AdminHeader title="Pages" description="Editable page content. Legal pages stay hidden (draft) until approved and published." />
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[600px] text-sm">
          <thead className="bg-surface"><tr><th className={th}>Page</th><th className={th}>URL</th><th className={th}>Status</th><th className={th}>Updated</th><th className={th} /></tr></thead>
          <tbody>
            {MANAGED_PAGES.map((p) => {
              const s = bySlug.get(p.slug);
              return (
                <tr key={p.slug} className="border-t border-line">
                  <td className={`${td} font-semibold`}>{p.title}{p.legal && <span className="ml-2 text-xs text-muted">legal</span>}</td>
                  <td className={`${td} font-mono text-xs`}>/{p.slug}</td>
                  <td className={td}>{s?.status === "published" ? <span className="font-semibold text-success">Published</span> : <span className="text-amber-600">{s ? "Draft" : "Default content"}</span>}</td>
                  <td className={td}>{s ? formatDate(s.updatedAt) : "—"}</td>
                  <td className={`${td} text-right`}><Link href={`/admin/pages/${p.slug}`} className="btn-outline min-h-9 px-3 text-sm">Edit</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
