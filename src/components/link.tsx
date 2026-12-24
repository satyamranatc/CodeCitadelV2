"use client";
import NextLink from "next/link";
import { useEffect, useRef, useState, type ComponentProps } from "react";

/** A pointer that only passes over a list rests on no link this long. */
const REST_MS = 120;

/**
 * Next's link loads every page whose link is on screen. Here each of those would be a server request
 * and several database reads, so this one waits until a finger or pointer is on the link, and stops when it leaves.
 * One that stayed ready would be loaded again after every save on the page. Lists of many pages say `prefetch={false}`,
 * and those load only when they are opened.
 */
export default function Link(props: ComponentProps<typeof NextLink>) {
  const [near, setNear] = useState(false), rest = useRef<ReturnType<typeof setTimeout>>(undefined), never = props.prefetch === false;
  const ready = () => { clearTimeout(rest.current); if (!never) setNear(true); }, away = () => { clearTimeout(rest.current); setNear(false); };
  const soon = () => { clearTimeout(rest.current); if (!never) rest.current = setTimeout(ready, REST_MS); };
  useEffect(() => () => clearTimeout(rest.current), []);
  return <NextLink {...props} prefetch={near ? null : false} onPointerEnter={(e) => { soon(); props.onPointerEnter?.(e); }} onPointerLeave={(e) => { away(); props.onPointerLeave?.(e); }} onBlur={(e) => { away(); props.onBlur?.(e); }} onPointerDown={(e) => { ready(); props.onPointerDown?.(e); }} onFocus={(e) => { soon(); props.onFocus?.(e); }} />;
}
