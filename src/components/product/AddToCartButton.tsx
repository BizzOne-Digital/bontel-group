"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, ShoppingCart } from "lucide-react";
import { useCart } from "@/store/cart";
import type { ProductCardDTO } from "@/types";
import { cn } from "@/utils";

interface Props {
  product: Pick<ProductCardDTO, "_id" | "slug" | "name" | "image" | "priceCents" | "condition" | "stock">;
  quantity?: number;
  className?: string;
  buyNow?: boolean;
}

export function AddToCartButton({ product, quantity = 1, className, buyNow = false }: Props) {
  const add = useCart((s) => s.add);
  const setOpen = useCart((s) => s.setOpen);
  const router = useRouter();
  const [added, setAdded] = useState(false);
  const disabled = product.stock <= 0;

  function onClick() {
    if (disabled) return;
    add(
      {
        productId: product._id,
        slug: product.slug,
        name: product.name,
        image: product.image,
        priceCents: product.priceCents,
        condition: product.condition,
        maxQuantity: product.stock,
      },
      quantity
    );
    if (buyNow) {
      router.push("/checkout");
      return;
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
    toast.success("Added to cart", {
      description: product.name,
      action: { label: "View cart", onClick: () => setOpen(true) },
    });
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(buyNow ? "btn-dark" : "btn-primary", "active:scale-[0.98]", className)}
    >
      {disabled ? (
        "Out of Stock"
      ) : buyNow ? (
        "Buy Now"
      ) : added ? (
        <>
          <Check className="h-4 w-4" /> Added
        </>
      ) : (
        <>
          <ShoppingCart className="h-4 w-4" /> Add to Cart
        </>
      )}
    </button>
  );
}
