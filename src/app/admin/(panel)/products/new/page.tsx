import { AdminHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";
import { getAllCategoriesAdmin } from "@/services/admin";

export const metadata = { title: "Add Product" };

export default async function NewProductPage() {
  const categories = await getAllCategoriesAdmin();
  return (
    <>
      <AdminHeader title="Add Product" description="Upload real photos of the actual item, including packaging, labels and any visible defects." />
      <ProductForm categories={categories.map((c) => ({ _id: c._id, name: c.name }))} />
    </>
  );
}
