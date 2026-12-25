"use client";
import { useEffect } from "react";
import { sawClass } from "@/server/actions/classes";
import { LOOK } from "./news-cards";

/** On a class that has something new. A page can be loaded before anyone opens it, so only the open one may say it was read. */
export function SawClass({ id }: { id: string }) {
  useEffect(() => { sawClass({ id }).then((r) => { if (r.ok) window.dispatchEvent(new Event(LOOK)); }, () => {}); }, [id]);
  return null;
}
