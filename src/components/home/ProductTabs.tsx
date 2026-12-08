"use client";

import { useState } from "react";
import { cn } from "@/utils";

/** Client-side tab switcher over server-rendered product grids (no extra fetches). */
export function ProductTabs({ tabs }: { tabs: { key: string; label: string; content: React.ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0]?.key);
  return (
    <div>
      <div role="tablist" aria-label="Product lists" className="mb-8 flex justify-center gap-2 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            id={`tab-${t.key}`}
            aria-selected={active === t.key}
            aria-controls={`panel-${t.key}`}
            onClick={() => setActive(t.key)}
            className={cn(
              "min-h-11 whitespace-nowrap rounded-full px-5 text-sm font-semibold transition-colors",
              active === t.key ? "bg-brand text-white" : "bg-surface text-ink hover:text-brand"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.key} role="tabpanel" id={`panel-${t.key}`} aria-labelledby={`tab-${t.key}`} hidden={active !== t.key}>
          {t.content}
        </div>
      ))}
    </div>
  );
}
