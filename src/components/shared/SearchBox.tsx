"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Loader2, Search, Tag, Folder, Package } from "lucide-react";
import { cn } from "@/utils";

interface Suggestion {
  type: "product" | "category" | "brand";
  label: string;
  href: string;
  meta?: string;
}

interface Props {
  placeholder?: string;
  size?: "hero" | "compact";
  autoFocus?: boolean;
  defaultValue?: string;
  onNavigate?: () => void;
}

/** Search with debounced suggestions, keyboard navigation, loading and empty states. */
export function SearchBox({ placeholder = "Search for parts, brands or categories...", size = "hero", autoFocus, defaultValue = "", onNavigate }: Props) {
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState(defaultValue);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const text = q.trim();
    if (text.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search/suggest?q=${encodeURIComponent(text)}`, { signal: ctrl.signal });
        const data = (await res.json()) as { suggestions: Suggestion[] };
        setItems(data.suggestions ?? []);
        setActive(-1);
        setOpen(true);
      } catch {
        /* aborted or offline */
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  function go(href: string) {
    setOpen(false);
    onNavigate?.();
    router.push(href);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (active >= 0 && items[active]) return go(items[active].href);
    const text = q.trim();
    go(text ? `/shop?q=${encodeURIComponent(text)}` : "/shop");
  }

  function onKey(e: React.KeyboardEvent) {
    if (!open || !items.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a <= 0 ? items.length - 1 : a - 1));
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const hero = size === "hero";
  const showList = open && q.trim().length >= 2;

  return (
    <form ref={boxRef} role="search" onSubmit={submit} className="relative w-full">
      <div
        className={cn(
          "flex items-center rounded-full bg-white shadow-[0_12px_40px_rgba(0,0,0,0.25)] ring-1 ring-black/5",
          hero ? "h-[60px] pl-5 pr-1.5 sm:h-[64px]" : "h-12 pl-4 pr-1"
        )}
      >
        <Search className="h-5 w-5 shrink-0 text-navy-950" aria-hidden="true" />
        <label htmlFor={`${listId}-input`} className="sr-only">
          Search parts
        </label>
        <input
          id={`${listId}-input`}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            if (e.target.value.trim().length < 2) {
              setItems([]);
              setOpen(false);
            }
          }}
          onFocus={() => items.length && setOpen(true)}
          onKeyDown={onKey}
          autoFocus={autoFocus}
          autoComplete="off"
          placeholder={placeholder}
          role="combobox"
          aria-expanded={showList}
          aria-controls={`${listId}-list`}
          aria-activedescendant={active >= 0 ? `${listId}-opt-${active}` : undefined}
          className="h-full min-w-0 flex-1 bg-transparent px-3 text-[15px] text-ink placeholder:text-muted focus:outline-none sm:text-base"
        />
        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin text-muted" aria-label="Loading suggestions" />}
        <button
          type="submit"
          className={cn(
            "rounded-full bg-brand font-semibold text-white transition-colors hover:bg-brand-hover",
            hero ? "h-12 px-6 text-base sm:h-[52px] sm:px-9" : "h-10 px-5 text-sm"
          )}
        >
          Search
        </button>
      </div>

      {showList && (
        <ul
          id={`${listId}-list`}
          role="listbox"
          className="absolute left-0 right-0 top-full z-40 mt-2 max-h-80 overflow-auto rounded-2xl border border-line bg-white p-2 text-left shadow-xl"
        >
          {items.length === 0 && !loading && (
            <li className="px-3 py-3 text-sm text-muted">
              No matches. Press Enter to search all inventory for &ldquo;{q.trim()}&rdquo;.
            </li>
          )}
          {items.map((s, i) => {
            const Icon = s.type === "category" ? Folder : s.type === "brand" ? Tag : Package;
            return (
              <li
                key={`${s.type}-${s.href}`}
                id={`${listId}-opt-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  go(s.href);
                }}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5",
                  i === active ? "bg-surface" : ""
                )}
              >
                <Icon className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">{s.label}</span>
                  {s.meta && <span className="block truncate text-xs text-muted">{s.meta}</span>}
                </span>
                <span className="text-[11px] font-medium uppercase tracking-wide text-muted">{s.type}</span>
              </li>
            );
          })}
        </ul>
      )}
    </form>
  );
}
