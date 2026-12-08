import {
  BadgeCheck,
  Boxes,
  Car,
  Cog,
  Headphones,
  Mail,
  Package,
  PackageSearch,
  Search,
  ShieldCheck,
  ShoppingCart,
  Tag,
  Truck,
  Wrench,
  type LucideIcon,
} from "lucide-react";

/** Admin-editable content stores icon names; map them to bundled SVG icons. */
export const ICONS: Record<string, LucideIcon> = {
  truck: Truck,
  package: Package,
  tag: Tag,
  shield: ShieldCheck,
  search: Search,
  boxes: Boxes,
  cog: Cog,
  cart: ShoppingCart,
  wrench: Wrench,
  car: Car,
  support: Headphones,
  mail: Mail,
  badge: BadgeCheck,
  inventory: PackageSearch,
};

export const ICON_NAMES = Object.keys(ICONS);

export function DynamicIcon({ name, className, strokeWidth = 1.8 }: { name: string; className?: string; strokeWidth?: number }) {
  const I = ICONS[name] ?? Package;
  return <I className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
