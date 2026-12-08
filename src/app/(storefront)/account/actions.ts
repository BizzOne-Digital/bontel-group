"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { requireCustomer } from "@/lib/auth/session";
import { User } from "@/models/User";
import { addressSchema, fieldErrors } from "@/validations";
import type { ActionResult } from "@/types";

export async function updateProfile(_p: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const user = await requireCustomer();
  const parsed = z
    .object({ name: z.string().trim().min(2).max(120), phone: z.string().trim().max(40).optional().or(z.literal("")) })
    .safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, error: "Please check your details.", fieldErrors: fieldErrors(parsed.error) };
  await connectDB();
  await User.updateOne({ _id: user.id }, { name: parsed.data.name, phone: parsed.data.phone });
  revalidatePath("/account");
  return { ok: true, message: "Profile updated." };
}

export async function addAddress(_p: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const user = await requireCustomer();
  const parsed = addressSchema.extend({ isDefault: z.coerce.boolean().optional() }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, error: "Please complete the address.", fieldErrors: fieldErrors(parsed.error) };
  await connectDB();
  const doc = await User.findById(user.id).select("addresses");
  if (!doc) return { ok: false, error: "Account not found." };
  if (doc.addresses.length >= 10) return { ok: false, error: "You can save up to 10 addresses." };
  if (parsed.data.isDefault || doc.addresses.length === 0) doc.addresses.forEach((a) => (a.isDefault = false));
  doc.addresses.push({ ...parsed.data, isDefault: parsed.data.isDefault || doc.addresses.length === 0 });
  await doc.save();
  revalidatePath("/account");
  return { ok: true, message: "Address saved." };
}

export async function removeAddress(addressId: string): Promise<ActionResult> {
  const user = await requireCustomer();
  if (!Types.ObjectId.isValid(addressId)) return { ok: false, error: "Invalid address" };
  await connectDB();
  await User.updateOne({ _id: user.id }, { $pull: { addresses: { _id: addressId } } });
  revalidatePath("/account");
  return { ok: true };
}
