import type { ReactNode } from "react";
import { cx } from "./ui";

/** What every drawing in the notes is made with. Those with lines are 360 wide, the size of a phone, so their words stay readable there. */
export type Items<T> = { items: T };
export const TONE = ["bg-brand-soft", "bg-gold-soft", "bg-[#dcf5ea] dark:bg-[#0a2c20]", "bg-danger-soft"];
export const Svg = ({ h, label, children, className = "max-w-[34rem]" }: { h: number; label: string; children: ReactNode; className?: string }) => <svg viewBox={`0 0 360 ${h}`} role="img" aria-label={label} className={cx("mx-auto block w-full", className)}>{children}</svg>;
export const Head = () => <defs><marker id="to" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1 7 4 1 7" fill="none" className="stroke-brand" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></marker></defs>;
export const Txt = ({ x, y, children, className = "fill-ink", size = 12.5, bold, middle }: { x: number; y: number; children: ReactNode; className?: string; size?: number; bold?: boolean; middle?: boolean }) => <text x={x} y={y} fontSize={size} fontWeight={bold ? 600 : 400} textAnchor={middle ? "middle" : undefined} className={className} xmlSpace="preserve">{children}</text>;
export const Down = ({ text }: { text?: string }) => <div className="flex flex-col items-center gap-1 py-1 text-center text-base text-muted">{text && <span className="max-w-[18ch] font-medium text-brand-strong">{text}</span>}<svg aria-hidden viewBox="0 0 16 28" className="h-7 w-4"><path d="M8 1v24M2.5 19.5 8 25l5.5-5.5" fill="none" className="stroke-brand" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" /></svg></div>;
