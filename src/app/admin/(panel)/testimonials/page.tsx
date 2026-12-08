import { AdminHeader } from "@/components/admin/ui";
import { CollectionManager } from "@/components/admin/CollectionManager";
import type { Field } from "@/components/admin/FieldsForm";
import { listCollection } from "@/services/admin";

export const metadata = { title: "Testimonials" };

const fields: Field[] = [
  { key: "name", label: "Customer name", type: "text" },
  { key: "role", label: "Role / location (optional)", type: "text" },
  { key: "quote", label: "Testimonial", type: "textarea" },
  { key: "image", label: "Photo (optional, with permission)", type: "image", folder: "misc", aspect: "aspect-square max-w-[160px]" },
  { key: "order", label: "Order", type: "number" },
  { key: "verified", label: "I confirm this is a real customer testimonial with permission to publish", type: "checkbox" },
  { key: "visible", label: "Published", type: "checkbox" },
];

export default async function TestimonialsAdmin() {
  const items = await listCollection("testimonials");
  return (
    <>
      <AdminHeader title="Testimonials" description="Only verified, real testimonials can be published. The homepage section hides itself when none are published." />
      <CollectionManager
        kind="testimonials"
        items={items as never}
        fields={fields}
        titleKey="name"
        subtitleKey="quote"
        badge={undefined}
        blank={{ name: "", role: "", quote: "", image: "", order: 0, verified: false, visible: false }}
      />
    </>
  );
}
