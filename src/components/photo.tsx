"use client";
import { useState } from "react";

/** Covers the initials under it, and steps aside if the photo can't be loaded. */
export function Photo({ src }: { src: string }) {
  const [failed, setFailed] = useState("");
  if (failed === src) return null;
  // Google already serves these small, so resizing them again would only cost time. A photo can fail before this code runs, hence the check on arrival.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={(el) => { if (el?.complete && !el.naturalWidth) setFailed(src); }} loading="lazy" src={src} alt="" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(src)} className="absolute inset-0 size-full object-cover" />;
}
