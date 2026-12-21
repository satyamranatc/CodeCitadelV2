import type { Role } from "@/lib/rbac";
import { ROLE_META } from "@/lib/rbac";
import { Award, Bulb, Crown, ShieldCheck, Sparkle, type Icon } from "./icons";
import { cx } from "./ui";

const LOOK: Record<Role, { icon: Icon; pill: string; filled?: boolean }> = {
  admin: {
    icon: Crown,
    filled: true,
    pill: "bg-brand text-on-brand border-brand shadow-xs",
  },
  management: {
    icon: ShieldCheck,
    filled: true,
    pill: "bg-gold-soft text-[#7a4a00] border-gold-mark/50 dark:text-gold-mark",
  },
  teacher: {
    icon: Sparkle,
    filled: true,
    pill: "bg-brand-soft text-brand-strong border-brand/25",
  },
  student: {
    icon: Award,
    filled: true,
    pill: "bg-sunken text-ink border-line-strong",
  },
  tester: {
    icon: Bulb,
    filled: true,
    pill: "bg-warn-soft text-warn border-warn/30",
  },
};

/** Cute branded role pill with a dedicated icon for each CodeCitadel role. */
export function RoleBadge({
  role,
  size = "md",
  full = true,
  className,
}: {
  role: Role;
  size?: "sm" | "md";
  full?: boolean;
  className?: string;
}) {
  const meta = ROLE_META[role];
  const look = LOOK[role];
  const Icon = look.icon;
  return (
    <span
      title={meta.tagline}
      className={cx(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border font-medium whitespace-nowrap",
        size === "sm" ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-sm",
        look.pill,
        className,
      )}
    >
      <Icon filled={look.filled} className={size === "sm" ? "size-3.5" : "size-4"} aria-hidden />
      <span>{full ? meta.name : meta.short}</span>
    </span>
  );
}
