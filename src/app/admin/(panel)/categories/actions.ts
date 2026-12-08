"use server";

import { revalidatePath, updateTag } from "next/cache";
import { Types } from "mongoose";
import { adminAction } from "@/lib/auth/admin";
import { connectDB } from "@/lib/db/connect";
import { audit } from "@/lib/security";
import { cleanupReplacedImages } from "@/lib/uploads/store";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";
import { categorySchema, fieldErrors } from "@/validations";
import { slugify } from "@/utils";

function refresh() {
  updateTag("categories");
  updateTag("products");
  revalidatePath("/admin/categories");
}

export async function saveCategory(id: string | null, raw: unknown) {
  return adminAction<undefined>(async (admin) => {
    const parsed = categorySchema.safeParse(raw);
    if (!parsed.success) return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
    await connectDB();
    const data = { ...parsed.data, slug: slugify(parsed.data.slug || parsed.data.name) };
    if (id) {
      if (!Types.ObjectId.isValid(id)) return { ok: false, error: "Invalid category" };
      const before = await Category.findById(id).select("image").lean();
      await Category.updateOne({ _id: id }, data, { runValidators: true });
      await cleanupReplacedImages([before?.image], [data.image]);
      await audit(admin, "category.update", "Category", id, { name: data.name });
    } else {
      const c = await Category.create(data);
      await audit(admin, "category.create", "Category", String(c._id), { name: data.name });
    }
    refresh();
    return { ok: true, message: "Category saved." };
  });
}

export async function deleteCategory(id: string) {
  return adminAction<undefined>(async (admin) => {
    if (!Types.ObjectId.isValid(id)) return { ok: false, error: "Invalid category" };
    await connectDB();
    const count = await Product.countDocuments({ category: id, status: { $ne: "archived" } });
    if (count > 0) return { ok: false, error: `${count} product(s) use this category. Move them first, or hide the category instead.` };
    const c = await Category.findByIdAndDelete(id).lean();
    await cleanupReplacedImages([c?.image], []);
    await audit(admin, "category.delete", "Category", id, { name: c?.name });
    refresh();
    return { ok: true, message: "Category deleted." };
  });
}
