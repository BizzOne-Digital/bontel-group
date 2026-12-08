"use client";

import { ArrowUp } from "lucide-react";

export function BackToTop() {
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Back to top"
      className="flex h-11 w-11 items-center justify-center rounded-full bg-brand text-white hover:bg-brand-hover"
    >
      <ArrowUp className="h-5 w-5" />
    </button>
  );
}
