"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { PLACEHOLDER_IMAGE, safeImage } from "@/utils";

/** next/image wrapper: validates the URL, serves SVG unoptimized, and falls back on load errors. */
export function SmartImage({ src, alt, ...rest }: Omit<ImageProps, "src"> & { src?: string | null }) {
  const initial = safeImage(typeof src === "string" ? src : undefined);
  const [current, setCurrent] = useState(initial);
  const [prevInitial, setPrevInitial] = useState(initial);
  if (initial !== prevInitial) {
    setPrevInitial(initial);
    setCurrent(initial);
  }
  return (
    <Image
      {...rest}
      src={current}
      alt={alt}
      unoptimized={current.endsWith(".svg") || rest.unoptimized}
      onError={() => setCurrent(PLACEHOLDER_IMAGE)}
    />
  );
}
