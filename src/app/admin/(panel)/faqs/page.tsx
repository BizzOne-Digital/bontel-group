import { AdminHeader } from "@/components/admin/ui";
import { CollectionManager } from "@/components/admin/CollectionManager";
import type { Field } from "@/components/admin/FieldsForm";
import { listCollection } from "@/services/admin";

export const metadata = { title: "FAQs" };

const fields: Field[] = [
  { key: "question", label: "Question", type: "text" },
  { key: "group", label: "Group", type: "text" },
  { key: "answer", label: "Answer", type: "textarea", rows: 5 },
  { key: "order", label: "Order", type: "number" },
  { key: "visible", label: "Visible", type: "checkbox" },
];

export default async function FaqsAdmin() {
  const items = await listCollection("faqs");
  return (
    <>
      <AdminHeader title="FAQs" description="Shown on the FAQ page and homepage." />
      <CollectionManager kind="faqs" items={items as never} fields={fields} titleKey="question" subtitleKey="answer" blank={{ question: "", answer: "", group: "General", order: 0, visible: true }} />
    </>
  );
}
