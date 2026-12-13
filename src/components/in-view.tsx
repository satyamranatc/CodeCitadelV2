"use client";
import { useEffect, useRef } from "react";

/** On a phone, a sideways list starts where the chosen item is. `on` names that item, marked with aria-current. */
export function InView({ on, ...p }: { on: string | number } & React.ComponentProps<"nav">) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = box.current, item = nav?.querySelector<HTMLElement>("[aria-current]");
    if (nav && item && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: nav.scrollLeft + item.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - item.offsetWidth) / 2 });
  }, [on]);
  return <nav ref={box} {...p} />;
}
