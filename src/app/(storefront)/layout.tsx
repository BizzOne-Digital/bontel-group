import { Suspense } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only z-[100] rounded bg-brand px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <Suspense fallback={<div className="h-[116px] border-b border-line bg-white lg:h-[136px]" />}>
        <Header />
      </Suspense>
      <main id="main" className="min-h-[60vh]">
        {children}
      </main>
      <Suspense fallback={<div className="h-80 bg-navy-950" />}>
        <Footer />
      </Suspense>
      <CartDrawer />
    </>
  );
}
