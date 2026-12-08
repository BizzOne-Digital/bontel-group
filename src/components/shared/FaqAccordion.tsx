"use client";

import { useId, useState } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/utils";

export function FaqAccordion({ items }: { items: { _id: string; question: string; answer: string }[] }) {
  const [open, setOpen] = useState<string | null>(items[0]?._id ?? null);
  const base = useId();
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
      {items.map((f) => {
        const isOpen = open === f._id;
        return (
          <li key={f._id}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`${base}-${f._id}`}
                onClick={() => setOpen(isOpen ? null : f._id)}
                className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-left text-[16px] font-bold text-ink hover:text-brand sm:px-6"
              >
                {f.question}
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all duration-300",
                    isOpen ? "rotate-45 bg-brand text-white" : "bg-surface text-brand"
                  )}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>
            </h3>
            <div
              id={`${base}-${f._id}`}
              className={cn("grid transition-[grid-template-rows] duration-300", isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}
            >
              <div className="overflow-hidden">
                <p className="whitespace-pre-line px-5 pb-5 text-[15px] leading-relaxed text-muted sm:px-6">{f.answer}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
