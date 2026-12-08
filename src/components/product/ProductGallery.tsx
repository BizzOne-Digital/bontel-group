"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { SmartImage } from "@/components/shared/SmartImage";
import { cn } from "@/utils";

/** Main image with hover zoom, thumbnail strip and keyboard-accessible fullscreen viewer. */
export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const list = images.length ? images : [""];
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [full, setFull] = useState(false);
  const current = list[index];
  const go = (d: number) => setIndex((i) => (i + d + list.length) % list.length);

  useEffect(() => {
    if (!full) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFull(false);
      if (e.key === "ArrowRight") setIndex((i) => (i + 1) % list.length);
      if (e.key === "ArrowLeft") setIndex((i) => (i - 1 + list.length) % list.length);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [full, list.length]);

  return (
    <div>
      <div
        className="group relative aspect-square cursor-zoom-in overflow-hidden rounded-2xl border border-line bg-surface"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        onMouseLeave={() => setZoom(null)}
        onClick={() => setFull(true)}
      >
        <SmartImage
          src={current}
          alt={`${name} — image ${index + 1} of ${list.length}`}
          fill
          priority
          sizes="(min-width:1024px) 45vw, 100vw"
          className="object-contain p-6 transition-transform duration-200"
          style={zoom ? { transform: "scale(1.9)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setFull(true);
          }}
          aria-label="Open fullscreen image viewer"
          className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-md hover:text-brand"
        >
          <Expand className="h-5 w-5" />
        </button>
      </div>
      {list.length > 1 && (
        <ul className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-6">
          {list.map((src, i) => (
            <li key={`${src}-${i}`}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show image ${i + 1}`}
                aria-current={i === index}
                className={cn(
                  "relative block aspect-square w-full overflow-hidden rounded-lg border-2 bg-surface",
                  i === index ? "border-brand" : "border-transparent hover:border-line"
                )}
              >
                <SmartImage src={src} alt="" fill sizes="96px" className="object-contain p-1" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {full && (
        <div role="dialog" aria-modal="true" aria-label={`${name} images`} className="fixed inset-0 z-[100] flex items-center justify-center bg-navy-950/95">
          <button onClick={() => setFull(false)} aria-label="Close viewer" className="absolute right-4 top-4 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
            <X className="h-6 w-6" />
          </button>
          {list.length > 1 && (
            <>
              <button onClick={() => go(-1)} aria-label="Previous image" className="absolute left-3 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button onClick={() => go(1)} aria-label="Next image" className="absolute right-3 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}
          <div className="relative h-[85vh] w-[92vw]">
            <SmartImage src={current} alt={`${name} — image ${index + 1}`} fill sizes="92vw" className="object-contain" />
          </div>
          <p className="absolute bottom-4 text-sm text-white/70">
            {index + 1} / {list.length}
          </p>
        </div>
      )}
    </div>
  );
}
