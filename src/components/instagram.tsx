"use client";
import { useEffect, useRef, useState } from "react";
import { INSTAGRAM } from "@/lib/site";
import { Buddy } from "./buddy";
import { noteFollow } from "./follow-memory";
import { ArrowRight, Heart } from "./icons";
import { SocialIcon } from "./social-links";
import { buttonClass, cx, Panel } from "./ui";
import "./instagram.css";

/** One picture from the click to the heart, in milliseconds. A new one waits until the last is done. */
const ONE_PICTURE = 3100, FACES = ["great", "good", "kind"] as const;
const followed = () => noteFollow("yes");

/** Counts the pictures taken: one when the camera is first seen, and another each time somebody points at what it belongs to. */
function usePictures<T extends HTMLElement>() {
  const box = useRef<T>(null), last = useRef(-ONE_PICTURE), [shot, setShot] = useState(0);
  const take = () => { const now = performance.now(); if (now - last.current < ONE_PICTURE) return; last.current = now; setShot((n) => n + 1); };
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => { if (!e?.isIntersecting) return; seen.disconnect(); last.current = performance.now(); setShot((n) => n || 1); }, { threshold: 0.6 });
    if (box.current) seen.observe(box.current);
    return () => seen.disconnect();
  }, []);
  return { box, shot, take };
}

/** The camera, only for the eye. Its lens looks at the pointer like every character here, and each picture has another face. */
function Camera({ shot, className }: { shot: number; className: string }) {
  return (
    <span aria-hidden className={cx("insta", className)} data-on={shot > 0 || undefined}>
      {[shot - 1, shot].filter((n) => n > 0).map((n) => (
        <span key={n} className="insta-photo" data-on={n === shot || undefined} data-old={n < shot || undefined}>
          <span className="insta-view"><Buddy mood={FACES[(n - 1) % FACES.length]!} className="w-4/5" /></span><Heart filled className="insta-heart" />
        </span>
      ))}
      <svg key={`camera ${shot}`} viewBox="0 0 120 120" className="insta-body looks">
        <rect width="120" height="120" rx="34" className="fill-brand" />
        <rect x="23" y="23" width="74" height="74" rx="22" fill="none" strokeWidth="8" className="stroke-white" />
        <circle cx="60" cy="60" r="18" strokeWidth="8" className="fill-brand-strong stroke-white" />
        <g className="face"><circle cx="60" cy="60" r="6" className="eye fill-white" /></g>
        <circle cx="81" cy="39" r="5" className="fill-white" /><circle cx="81" cy="39" r="5" className="insta-flash fill-white" opacity="0" />
      </svg>
    </span>
  );
}

/** On the landing page. */
export function InstagramBand({ heading }: { heading: string }) {
  const { box, shot, take } = usePictures<HTMLDivElement>();
  return (
    <div data-reveal className="grid grid-cols-1 items-center gap-x-16 gap-y-12 sm:grid-cols-[1fr_auto]">
      <div>
        <h2 className={heading}>Say hi on Instagram</h2>
        <p className="mt-5 max-w-[42ch] text-lg text-muted sm:text-xl">CodeCitadel is there too. Follow along, and bring a friend who wants to learn to code.</p>
        <p className="mt-8"><a href={INSTAGRAM.url} target="_blank" rel="noopener" onClick={followed} onPointerEnter={take} onFocus={take} className={buttonClass("secondary", "md", "min-h-13! px-6! text-lg [&_svg]:size-5!")}><SocialIcon kind="instagram" />Follow {INSTAGRAM.name}</a></p>
      </div>
      <div ref={box} onPointerEnter={take} className="justify-self-center sm:pr-6 lg:pr-20"><Camera shot={shot} className="w-40 sm:w-48 lg:w-52" /></div>
    </div>
  );
}

/** On the home screen: one quiet card, with the picture sliding out of its lower edge. */
export function InstagramCard({ className }: { className?: string }) {
  const { box, shot, take } = usePictures<HTMLAnchorElement>();
  return (
    <Panel className={cx("overflow-hidden", className)}>
      <a ref={box} href={INSTAGRAM.url} target="_blank" rel="noopener" onClick={followed} onPointerEnter={take} onFocus={take} className="group flex h-32 items-center gap-4 rounded-2xl pr-6 pl-5 transition-colors hover:bg-sunken">
        <span className="min-w-0 flex-1 leading-snug"><span className="block font-semibold">We&rsquo;re on Instagram</span><span className="mt-1 flex items-center gap-1.5 text-sm font-medium text-brand-strong">Follow {INSTAGRAM.name}<ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-1" /></span></span>
        <Camera shot={shot} className="mt-3 w-16 shrink-0 self-start" />
      </a>
    </Panel>
  );
}
