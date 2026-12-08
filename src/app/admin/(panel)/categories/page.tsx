import { AdminHeader } from "@/components/admin/ui";
import { CategoryManager } from "@/components/admin/CategoryManager";
import { getAllCategoriesAdmin } from "@/services/admin";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const categories = await getAllCategoriesAdmin();
  return (
    <>
      <AdminHeader title="Categories" description="Names, images, order and visibility of shop categories." />
      <CategoryManager categories={categories} />
    </>
  );
}
