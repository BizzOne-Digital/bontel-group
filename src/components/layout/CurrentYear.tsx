"use client";

/** Rendered on the client so the static shell never bakes in a stale year. */
export function CurrentYear() {
  return <span suppressHydrationWarning>{new Date().getFullYear()}</span>;
}
