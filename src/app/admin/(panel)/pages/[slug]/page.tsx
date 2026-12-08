import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/ui";
import { PageEditor } from "@/components/admin/PageEditor";
import { MANAGED_PAGES } from "@/lib/defaults";
import { getPageForAdmin } from "@/services/admin";

export const metadata = { title: "Edit Page" };

export default async function EditPageAdmin({ params }: PageProps<"/admin/pages/[slug]">) {
  const { slug } = await params;
  const def = MANAGED_PAGES.find((p) => p.slug === slug);
  if (!def) notFound();
  const page = await getPageForAdmin(slug);
  return (
    <>
      <AdminHeader title={`Edit: ${def.title}`} description={`/${slug}`} />
      <PageEditor
        slug={slug}
        legal={def.legal}
        initial={{
          title: page?.title ?? def.title,
          intro: page?.intro ?? "",
          body: page?.body ?? "",
          bannerImage: page?.bannerImage ?? "",
          status: page?.status ?? "draft",
          seoTitle: page?.seoTitle ?? "",
          seoDescription: page?.seoDescription ?? "",
        }}
      />
    </>
  );
}
