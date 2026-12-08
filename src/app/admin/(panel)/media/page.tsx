import { AdminHeader, AdminPagination, Empty, Panel } from "@/components/admin/ui";
import { MediaGrid, MediaUpload } from "@/components/admin/MessagesAndMedia";
import { listMedia } from "@/services/admin";

export const metadata = { title: "Media Library" };

export default async function MediaPage({ searchParams }: PageProps<"/admin/media">) {
  const sp = await searchParams;
  const r = await listMedia(Number(sp.page) || 1);
  return (
    <>
      <AdminHeader title="Media Library" description={`${r.total} image(s) stored in MongoDB. Images in use cannot be deleted.`} />
      <Panel className="mb-6"><MediaUpload /></Panel>
      {r.items.length === 0 ? <Empty>No uploads yet.</Empty> : <MediaGrid items={r.items} />}
      <AdminPagination page={r.page} pages={r.pages} baseHref={(p) => `/admin/media?page=${p}`} />
    </>
  );
}
