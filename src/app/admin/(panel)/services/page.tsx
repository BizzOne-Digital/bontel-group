import { AdminHeader } from "@/components/admin/ui";
import { CollectionManager } from "@/components/admin/CollectionManager";
import type { Field } from "@/components/admin/FieldsForm";
import { listCollection } from "@/services/admin";

export const metadata = { title: "Services" };

const fields: Field[] = [
  { key: "title", label: "Title", type: "text" },
  { key: "icon", label: "Icon", type: "select", options: [{"value":"search","label":"search"},{"value":"inventory","label":"inventory"},{"value":"mail","label":"mail"},{"value":"cart","label":"cart"},{"value":"truck","label":"truck"},{"value":"wrench","label":"wrench"},{"value":"car","label":"car"},{"value":"cog","label":"cog"},{"value":"package","label":"package"},{"value":"support","label":"support"}] },
  { key: "summary", label: "Summary", type: "textarea", rows: 2 },
  { key: "body", label: "Details (optional)", type: "textarea" },
  { key: "image", label: "Image (1200×900)", type: "image", folder: "pages" },
  { key: "order", label: "Order", type: "number" },
  { key: "visible", label: "Visible", type: "checkbox" },
];

export default async function ServicesAdmin() {
  const items = await listCollection("services");
  return (
    <>
      <AdminHeader title="Services" description="Cards shown on the Services page. If empty, sensible defaults are shown." />
      <CollectionManager kind="services" items={items as never} fields={fields} titleKey="title" subtitleKey="summary" blank={{ title: "", icon: "search", summary: "", body: "", image: "", order: 0, visible: true }} />
    </>
  );
}
