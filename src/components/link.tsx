"use client";
import NextLink from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * Next's link loads every page whose link is on screen. Here each of those would be a server request
 * and several database reads, so this one waits until a finger or pointer is on the link.
 */
export default function Link(props: ComponentProps<typeof NextLink>) {
  const [near, setNear] = useState(false), ready = () => setNear(true);
  return <NextLink {...props} prefetch={near ? null : false} onPointerEnter={(e) => { ready(); props.onPointerEnter?.(e); }} onPointerDown={(e) => { ready(); props.onPointerDown?.(e); }} onFocus={(e) => { ready(); props.onFocus?.(e); }} />;
}
