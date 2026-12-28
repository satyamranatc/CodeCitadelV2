import cx from "clsx";

/** A little citadel with a face. It is glad, calm or kind, and never sad at a student. */
export function Buddy({ mood, className = "size-24", cheer }: { mood: "great" | "good" | "kind"; className?: string; /** Jumps for joy as soon as it appears, for something that was just finished. */ cheer?: boolean }) {
  return (
    <svg viewBox="0 0 96 96" className={cx("looks", className)} data-trick={mood === "kind" ? "nod" : "buddy"} data-play={cheer ? "" : undefined} aria-hidden>
      <ellipse cx="48" cy="89" rx="30" ry="4" className="shade fill-brand-pale opacity-60" />
      <g className="jump"><g className="animate-[drift_5s_ease-in-out_infinite] motion-reduce:animate-none">
        <path d="M48 22V7" strokeWidth="3" strokeLinecap="round" className="stroke-brand-strong" /><path d="M49.5 7.5h17l-5 5.5 5 5.5h-17z" className="flag fill-gold-mark" />
        <path d="M20 86V31a4 4 0 0 1 4-4h6v7h9v-7h18v7h9v-7h6a4 4 0 0 1 4 4v55a1 1 0 0 1-1 1H21a1 1 0 0 1-1-1z" className="fill-brand" />
        <path d="M40 87V76a8 8 0 0 1 16 0v11z" className="fill-brand-strong" />
        <g className="face">{mood === "great" ? <path d="M32 50q4-6 8 0M56 50q4-6 8 0" fill="none" strokeWidth="3.2" strokeLinecap="round" className="stroke-white" /> : <><circle cx="36" cy="49" r="3.6" className="eye fill-white" /><circle cx="60" cy="49" r="3.6" className="eye fill-white" /></>}
        <path d={mood === "great" ? "M41 56q7 10 14 0z" : mood === "good" ? "M42 57q6 5 12 0" : "M43 58.5q5 2.5 10 0"} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={cx("stroke-white", mood === "great" ? "fill-white" : "fill-none")} />
        <circle cx="29" cy="57" r="3.4" className="fill-white opacity-30" /><circle cx="67" cy="57" r="3.4" className="fill-white opacity-30" /></g>
      </g></g>
    </svg>
  );
}
