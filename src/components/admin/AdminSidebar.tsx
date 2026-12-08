"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Boxes,
  FileText,
  FolderTree,
  Home,
  Images,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  HelpCircle,
  Package,
  Receipt,
  Search,
  Settings,
  ShoppingBag,
  Users,
  Wrench,
  X,
  Library,
  DollarSign,
} from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { adminLogoutAction } from "@/lib/auth/actions";
import { cn } from "@/utils";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes },
  { href: "/admin/pricing", label: "Pricing", icon: DollarSign },
  { href: "/admin/homepage", label: "Homepage", icon: Home },
  { href: "/admin/pages", label: "Pages", icon: FileText },
  { href: "/admin/services", label: "Services", icon: Wrench },
  { href: "/admin/testimonials", label: "Testimonials", icon: MessageSquareQuote },
  { href: "/admin/faqs", label: "FAQs", icon: HelpCircle },
  { href: "/admin/gallery", label: "Gallery", icon: Images },
  { href: "/admin/media", label: "Media Library", icon: Library },
  { href: "/admin/messages", label: "Contact Messages", icon: Inbox },
  { href: "/admin/seo", label: "SEO Settings", icon: Search },
  { href: "/admin/settings", label: "Website Settings", icon: Settings },
  { href: "/admin/audit", label: "Audit Log", icon: Receipt },
];

export function AdminSidebar({ name }: { name: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [prev, setPrev] = useState(pathname);
  if (prev !== pathname) {
    setPrev(pathname);
    setOpen(false);
  }
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const nav = (
    <nav aria-label="Admin" className="flex h-full flex-col">
      <div className="flex h-20 items-center justify-between px-5">
        <Link href="/admin"><Logo light compact /></Link>
        <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-6 w-6 text-white" /></button>
      </div>
      <ul className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
        {NAV.map((n) => (
          <li key={n.href}>
            <Link
              href={n.href}
              aria-current={active(n.href) ? "page" : undefined}
              className={cn(
                "flex min-h-10 items-center gap-3 rounded-lg px-3 text-[14px] font-medium transition-colors",
                active(n.href) ? "bg-brand text-white" : "text-white/70 hover:bg-white/5 hover:text-white"
              )}
            >
              <n.icon className="h-[18px] w-[18px]" aria-hidden="true" /> {n.label}
            </Link>
          </li>
        ))}
      </ul>
      <div className="border-t border-white/10 p-3">
        <p className="truncate px-3 pb-2 text-xs text-white/50">Signed in as {name}</p>
        <Link href="/" target="_blank" className="flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm text-white/70 hover:text-white">View website ↗</Link>
        <form action={adminLogoutAction}>
          <button className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm text-red-300 hover:bg-white/5">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </form>
      </div>
    </nav>
  );

  return (
    <>
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between bg-navy-950 px-4 lg:hidden">
        <Logo light compact />
        <button onClick={() => setOpen(true)} aria-label="Open admin menu" className="flex h-11 w-11 items-center justify-center text-white"><Menu className="h-6 w-6" /></button>
      </div>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-navy-950 lg:block">{nav}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-navy-950">{nav}</aside>
        </div>
      )}
    </>
  );
}
