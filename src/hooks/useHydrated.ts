"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** True only after hydration — avoids server/client mismatches for localStorage-backed state. */
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
