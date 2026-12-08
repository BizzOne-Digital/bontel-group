"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Menu, Search, ShoppingCart, User, X } from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { SearchBox } from "@/components/shared/SearchBox";
import { cartCount, useCart } from "@/store/cart";
import { useHydrated } from "@/hooks/useHydrated";
import { cn } from "@/utils";

interface NavItem {
  href: string;
  label: string;
  dropdown?: boolean;
}

interface Props {
  nav: NavItem[];
  categories: { name: string; slug: string }[];
  logoUrl?: string;
  tagline?: string;
}

export function MainNav({ nav, categories, logoUrl, tagline }: Props) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [mobileShop, setMobileShop] = useState(false);
  const hydrated = useHydrated();
  const items = useCart((s) => s.items);
  const setCartOpen = useCart((s) => s.setOpen);
  const count = hydrated ? cartCount(items) : 0;
  const shopRef = useRef<HTMLLIElement>(null);
  const [prevPath, setPrevPath] = useState(pathname);

  // Close menus on route change (state adjustment during render, no effect needed).
  if (pathname !== prevPath) {
    setPrevPath(pathname);
    setDrawer(false);
    setShopOpen(false);
    setSearchOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawer || searchOpen ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawer(false);
        setSearchOpen(false);
        setShopOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [drawer, searchOpen]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 border-b border-line bg-white transition-shadow duration-300",
          scrolled && "shadow-[0_8px_24px_rgba(7,22,37,0.08)]"
        )}
      >
        <div className="container-x flex h-[72px] items-center justify-between gap-2 sm:gap-4 lg:h-[92px]">
          <Link href="/" aria-label="FindYourParts home" className="min-w-0 shrink">
            <span className="hidden sm:block">
              <Logo logoUrl={logoUrl} tagline={tagline} />
            </span>
            <span className="sm:hidden">
              <Logo compact logoUrl={logoUrl} />
            </span>
          </Link>

          <nav aria-label="Main" className="hidden xl:block">
            <ul className="flex items-center gap-1">
              {nav.map((item) =>
                item.dropdown ? (
                  <li
                    key={item.href}
                    ref={shopRef}
                    className="relative"
                    onMouseEnter={() => setShopOpen(true)}
                    onMouseLeave={() => setShopOpen(false)}
                  >
                    <div className="flex items-center">
                      <NavLink href={item.href} active={isActive(item.href)}>
                        {item.label}
                      </NavLink>
                      <button
                        type="button"
                        aria-label="Show shop categories"
                        aria-expanded={shopOpen}
                        aria-haspopup="true"
                        onClick={() => setShopOpen((o) => !o)}
                        className="-ml-2 rounded p-1 text-ink hover:text-brand"
                      >
                        <ChevronDown className={cn("h-4 w-4 transition-transform", shopOpen && "rotate-180")} />
                      </button>
                    </div>
                    <AnimatePresence>
                      {shopOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 8 }}
                          transition={{ duration: 0.18 }}
                          className="absolute left-1/2 top-full z-50 w-[420px] -translate-x-1/2 pt-3"
                        >
                          <div className="rounded-2xl border border-line bg-white p-3 shadow-2xl">
                            <ul className="grid grid-cols-2 gap-1">
                              {categories.map((c) => (
                                <li key={c.slug}>
                                  <Link
                                    href={`/shop/${c.slug}`}
                                    className="block rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-surface hover:text-brand focus:bg-surface"
                                  >
                                    {c.name}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                            <Link
                              href="/shop"
                              className="mt-2 block rounded-lg bg-surface px-3 py-2.5 text-center text-sm font-semibold text-brand hover:bg-brand hover:text-white"
                            >
                              View all products
                            </Link>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                ) : (
                  <li key={item.href}>
                    <NavLink href={item.href} active={isActive(item.href)}>
                      {item.label}
                    </NavLink>
                  </li>
                )
              )}
            </ul>
          </nav>

          <div className="flex shrink-0 items-center gap-0 sm:gap-3">
            <IconButton label="Search" onClick={() => setSearchOpen(true)}>
              <Search className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={1.9} />
            </IconButton>
            <Link
              href="/account"
              aria-label="My account"
              className="hidden h-11 w-11 items-center justify-center rounded-full text-navy-950 hover:text-brand sm:flex"
            >
              <User className="h-7 w-7" strokeWidth={1.9} />
            </Link>
            <IconButton label={`Cart, ${count} items`} onClick={() => setCartOpen(true)}>
              <span className="relative">
                <ShoppingCart className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={1.9} />
                <span className="absolute -right-2.5 -top-2.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] font-bold text-white ring-2 ring-white">
                  {count}
                </span>
              </span>
            </IconButton>
            <IconButton label="Open menu" className="xl:hidden" onClick={() => setDrawer(true)}>
              <Menu className="h-7 w-7" />
            </IconButton>
          </div>
        </div>
      </header>

      {/* Search overlay */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search products"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-navy-950/80 backdrop-blur-sm"
            onClick={(e) => e.target === e.currentTarget && setSearchOpen(false)}
          >
            <motion.div
              initial={{ y: -20 }}
              animate={{ y: 0 }}
              className="container-x mt-24 max-w-3xl"
            >
              <div className="mb-4 flex justify-end">
                <button
                  onClick={() => setSearchOpen(false)}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                  aria-label="Close search"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
              <SearchBox autoFocus onNavigate={() => setSearchOpen(false)} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div
              className="fixed inset-0 z-[60] bg-navy-950/60"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(false)}
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.28 }}
              className="fixed right-0 top-0 z-[70] flex h-full w-[86%] max-w-sm flex-col bg-white shadow-2xl"
            >
              <div className="flex h-[72px] items-center justify-between border-b border-line px-5">
                <Logo compact logoUrl={logoUrl} />
                <button
                  onClick={() => setDrawer(false)}
                  aria-label="Close menu"
                  className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
              <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-3 py-4">
                <ul className="space-y-1">
                  {nav.map((item) => (
                    <li key={item.href}>
                      {item.dropdown ? (
                        <>
                          <div className="flex items-center">
                            <Link
                              href={item.href}
                              className={cn(
                                "flex min-h-12 flex-1 items-center rounded-lg px-3 text-base font-semibold",
                                isActive(item.href) ? "text-brand" : "text-ink"
                              )}
                            >
                              {item.label}
                            </Link>
                            <button
                              onClick={() => setMobileShop((o) => !o)}
                              aria-expanded={mobileShop}
                              aria-label="Toggle shop categories"
                              className="flex h-12 w-12 items-center justify-center rounded-lg hover:bg-surface"
                            >
                              <ChevronDown className={cn("h-5 w-5 transition-transform", mobileShop && "rotate-180")} />
                            </button>
                          </div>
                          {mobileShop && (
                            <ul className="mb-2 ml-3 border-l-2 border-brand/30 pl-3">
                              {categories.map((c) => (
                                <li key={c.slug}>
                                  <Link href={`/shop/${c.slug}`} className="flex min-h-11 items-center px-2 text-[15px] text-ink/80">
                                    {c.name}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          )}
                        </>
                      ) : (
                        <Link
                          href={item.href}
                          className={cn(
                            "flex min-h-12 items-center rounded-lg px-3 text-base font-semibold",
                            isActive(item.href) ? "bg-surface text-brand" : "text-ink"
                          )}
                        >
                          {item.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="border-t border-line p-4">
                <Link href="/account" className="btn-dark w-full">
                  <User className="h-5 w-5" /> My Account
                </Link>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function NavLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-[92px] items-center px-4 text-[15px] font-semibold transition-colors",
        active ? "text-brand" : "text-ink hover:text-brand"
      )}
    >
      {children}
      <span
        className={cn(
          "absolute bottom-6 left-4 right-4 h-[3px] origin-left rounded-full bg-brand transition-transform duration-300",
          active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
        )}
      />
    </Link>
  );
}

function IconButton({
  label,
  onClick,
  children,
  className,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn("flex h-11 w-11 items-center justify-center rounded-full text-navy-950 hover:text-brand", className)}
    >
      {children}
    </button>
  );
}
