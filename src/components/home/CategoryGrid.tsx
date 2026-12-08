import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { SmartImage } from "@/components/shared/SmartImage";
import type { CategoryDTO } from "@/types";

export function CategoryGrid({ categories }: { categories: CategoryDTO[] }) {
  if (!categories.length) {
    return (
      <p className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-muted">
        Categories will appear here once they are added in the admin portal.
      </p>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 2xl:grid-cols-8">
      {categories.map((c, i) => (
        <li key={c._id}>
          <Link
            href={`/shop/${c.slug}`}
            className="group flex h-full flex-col rounded-2xl border border-transparent bg-white p-3 shadow-[0_6px_22px_rgba(16,24,40,0.07)] transition-all duration-300 hover:-translate-y-1 hover:border-brand hover:shadow-[0_16px_36px_rgba(0,107,255,0.14)] sm:p-4"
          >
            <div className="relative aspect-square overflow-hidden rounded-xl">
              <SmartImage
                src={c.image}
                alt={`${c.name} category`}
                fill
                priority={i < 4}
                sizes="(min-width:1536px) 12vw, (min-width:768px) 22vw, 45vw"
                className="object-contain transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-[15px] font-bold leading-tight text-ink sm:text-[17px]">{c.name}</span>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-colors group-hover:bg-brand-hover">
                <ChevronRight className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
