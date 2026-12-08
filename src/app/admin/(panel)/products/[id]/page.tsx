import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";
import { StockAdjuster } from "@/components/admin/StockAdjuster";
import { getAdminProduct, getAllCategoriesAdmin } from "@/services/admin";

export const metadata = { title: "Edit Product" };

export default async function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  const { id } = await params;
  const [product, categories] = await Promise.all([getAdminProduct(id), getAllCategoriesAdmin()]);
  if (!product) notFound();
  return (
    <>
      <AdminHeader
        title="Edit Product"
        description={`${product.sku} · ${product.reserved ?? 0} unit(s) currently reserved by checkouts`}
        actions={product.status === "published" ? <Link href={`/product/${product.slug}`} target="_blank" className="btn-outline">View on site ↗</Link> : undefined}
      />
      <div className="mb-6"><StockAdjuster id={product._id} stock={product.stock} /></div>
      <ProductForm product={product} categories={categories.map((c) => ({ _id: c._id, name: c.name }))} />
    </>
  );
}
