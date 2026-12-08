import { AdminHeader } from "@/components/admin/ui";
import { CollectionManager } from "@/components/admin/CollectionManager";
import type { Field } from "@/components/admin/FieldsForm";
import { listCollection } from "@/services/admin";

export const metadata = { title: "Gallery" };

const fields: Field[] = [
  { key: "image", label: "Image", type: "image", folder: "gallery" },
  { key: "title", label: "Title", type: "text" },
  { key: "alt", label: "Alt text (describe the image)", type: "text" },
  { key: "order", label: "Order", type: "number" },
  { key: "visible", label: "Visible", type: "checkbox" },
];

export default async function GalleryAdmin() {
  const items = await listCollection("gallery");
  return (
    <>
      <AdminHeader title="Gallery" description="Warehouse and business photos for use across the website." />
      <CollectionManager kind="gallery" items={items as never} fields={fields} titleKey="title" subtitleKey="alt" blank={{ image: "", title: "", alt: "", order: 0, visible: true }} />
    </>
  );
}
