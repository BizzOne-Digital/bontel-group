import Link from "next/link";
import { SearchBox } from "@/components/shared/SearchBox";

export default function NotFound() {
  return (
    <div className="container-x section-y flex flex-col items-center text-center">
      <p className="font-display text-7xl font-black italic text-brand">404</p>
      <h1 className="mt-2 text-3xl font-extrabold">We couldn&apos;t find that page</h1>
      <p className="mt-3 max-w-md text-muted">The part or page may have been sold, moved or removed. Try searching our inventory.</p>
      <div className="mt-8 w-full max-w-xl"><SearchBox size="compact" /></div>
      <Link href="/shop" className="btn-primary mt-6">Browse All Parts</Link>
    </div>
  );
}
