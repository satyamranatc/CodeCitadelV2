"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Video, RefreshCw, ShieldCheck, ExternalLink } from "./icons";
import { Badge, Button, Panel, cx } from "./ui";

export interface MeetStatusView {
  envReady: boolean;
  provider: "google-meet";
  configured: boolean;
  spaceName: string | null;
  configuredAt: string | null;
  lastCheckedAt: string | null;
  googleConnected: boolean;
  googleEmail: string | null;
}

/**
 * Classroom Settings -> Live Meeting Configuration.
 * Handles Google OAuth connection, creating/verifying the single reusable Google Meet space,
 * and disconnecting — never displays raw Meet URLs or OAuth tokens.
 */
export function GoogleMeetSettings({
  classId,
  initial,
  notice,
}: {
  classId: string;
  initial: MeetStatusView;
  notice?: { ok?: boolean; text: string } | null;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<MeetStatusView>(initial);
  const [busy, setBusy] = useState<"connect" | "setup" | "recreate" | "disconnect" | null>(null);

  const connectGoogle = async () => {
    setBusy("connect");
    try {
      const res = await fetch(`/api/classrooms/${classId}/meeting/connect`, { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { authUrl?: string; error?: string };
      if (!res.ok || !data.authUrl) {
        toast.error(data.error ?? "Could not start Google OAuth.");
        return;
      }
      window.location.href = data.authUrl;
    } catch {
      toast.error("Could not reach the server.");
    } finally {
      setBusy(null);
    }
  };

  const disconnectGoogle = async () => {
    setBusy("disconnect");
    try {
      const res = await fetch(`/api/classrooms/${classId}/meeting/connect`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Could not disconnect Google account.");
        return;
      }
      setStatus((s) => ({ ...s, googleConnected: false, googleEmail: null }));
      toast.success("Google account disconnected.");
      router.refresh();
    } finally {
      setBusy(null);
    }
  };

  const setupSpace = async (forceRecreate = false) => {
    setBusy(forceRecreate ? "recreate" : "setup");
    try {
      const res = await fetch(`/api/classrooms/${classId}/meeting/setup`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ forceRecreate }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; created?: boolean; spaceName?: string; googleEmail?: string; error?: string };
      if (!res.ok || !data.ok) {
        toast.error(data.error ?? "Could not configure Google Meet space.");
        return;
      }
      const now = new Date().toISOString();
      setStatus((s) => ({
        ...s,
        configured: true,
        spaceName: data.spaceName ?? s.spaceName,
        configuredAt: data.created ? now : s.configuredAt ?? now,
        lastCheckedAt: now,
        googleEmail: data.googleEmail ?? s.googleEmail,
      }));
      toast.success(data.created ? "Reusable Google Meet space created for this classroom." : "Google Meet space verified and ready.");
      router.refresh();
    } catch {
      toast.error("Could not reach the server.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <Panel className="p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong">
            <Video className="size-5" aria-hidden />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-ink">Google Meet</h3>
              {status.configured ? (
                <Badge tone="brand">Configured</Badge>
              ) : (
                <Badge>Not set up</Badge>
              )}
            </div>
            <p className="mt-0.5 text-sm text-muted">
              One reusable Google Meet space for this classroom. Students join through Code Citadel without exposing raw links in the UI or Stream.
            </p>
          </div>
        </div>
      </div>

      {notice && (
        <div className={cx("rounded-xl px-3.5 py-2.5 text-sm font-medium", notice.ok ? "bg-brand-soft text-brand-strong" : "bg-danger-soft text-danger")}>
          {notice.text}
        </div>
      )}

      {!status.envReady && (
        <div className="rounded-xl border border-line bg-sunken p-3.5 text-xs text-muted space-y-1">
          <p className="font-semibold text-ink">Server OAuth credentials needed</p>
          <p>
            Set <code className="font-mono">GOOGLE_CLIENT_ID</code> and <code className="font-mono">GOOGLE_CLIENT_SECRET</code> in your server environment and authorize callback{" "}
            <code className="font-mono">/api/integrations/google/callback</code> in Google Cloud Console.
          </p>
        </div>
      )}

      <div className="grid gap-3 rounded-xl border border-line bg-sunken/50 p-4 text-sm sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Google Account</p>
          <p className="mt-1 font-medium text-ink">
            {status.googleConnected ? status.googleEmail || "Connected" : "Not connected"}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Classroom Meeting Space</p>
          <p className="mt-1 font-medium text-ink">
            {status.configured ? "Dedicated reusable space ready" : "No space created yet"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!status.googleConnected ? (
          <Button type="button" disabled={busy !== null || !status.envReady} onClick={connectGoogle}>
            {busy === "connect" ? "Redirecting to Google..." : "Connect Google account"}
          </Button>
        ) : (
          <>
            <Button type="button" disabled={busy !== null} onClick={() => setupSpace(false)}>
              {busy === "setup"
                ? "Working..."
                : status.configured
                  ? "Verify Meet space"
                  : "Create classroom Meet space"}
            </Button>
            {status.configured && (
              <Button type="button" variant="secondary" disabled={busy !== null} onClick={() => setupSpace(true)}>
                {busy === "recreate" ? "Recreating..." : "Recreate if expired"}
              </Button>
            )}
            <Button type="button" variant="quiet" disabled={busy !== null} onClick={disconnectGoogle}>
              {busy === "disconnect" ? "Disconnecting..." : "Disconnect"}
            </Button>
          </>
        )}
      </div>

      <p className="flex items-start gap-2 text-xs text-muted">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-strong" aria-hidden />
        <span>
          OAuth tokens are encrypted server-side. Meeting codes are reused across classes, though Google may expire unused codes after prolonged inactivity. Verified participant attendance sync requires a Google Workspace account with Meet API access.
        </span>
      </p>
    </Panel>
  );
}

/** Dedicated full-screen Google Meet launcher button (routes through authenticated /api/classrooms/[id]/live/join — zero raw URLs in DOM). */
export function LaunchMeetButton({
  classId,
  label = "Open Google Meet",
  variant = "primary",
  size = "sm",
}: {
  classId: string;
  label?: string;
  variant?: "primary" | "secondary";
  size?: "sm" | "md";
}) {
  const [opening, setOpening] = useState(false);

  const launch = async () => {
    setOpening(true);
    try {
      const res = await fetch(`/api/classrooms/${classId}/live/join`, { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; launchPath?: string; error?: string };
      if (!res.ok || !data.launchPath) {
        toast.error(data.error ?? "Could not open Google Meet right now.");
        return;
      }
      window.open(data.launchPath, "codecitadel-meet", "noopener,noreferrer");
    } catch {
      toast.error("Could not reach the server.");
    } finally {
      setOpening(false);
    }
  };

  return (
    <Button type="button" variant={variant} size={size} disabled={opening} onClick={launch}>
      <Video className="size-4" aria-hidden />
      <span>{opening ? "Opening..." : label}</span>
      <ExternalLink className="size-3.5 opacity-80" aria-hidden />
    </Button>
  );
}

/** Teacher-only panel inside Live Room to inspect Meet join attempts vs verified Google Meet participation & trigger API sync. */
export function MeetAttendancePanel({
  classId,
  joins,
  onSynced,
}: {
  classId: string;
  joins: {
    student: string;
    name: string;
    status: "requested" | "redirected" | "verified_joined" | "verified_left";
    requestedAt: number;
    redirectedAt: number | null;
    verifiedJoinedAt: number | null;
    verifiedLeftAt: number | null;
  }[];
  onSynced: () => void;
}) {
  const [syncing, setSyncing] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const sync = async () => {
    setSyncing(true);
    setNote(null);
    try {
      const res = await fetch(`/api/classrooms/${classId}/live/attendance`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; synced?: boolean; verifiedCount?: number; reason?: string; error?: string };
      if (!res.ok) {
        toast.error(data.error ?? "Sync failed.");
        return;
      }
      if (data.reason) setNote(data.reason);
      if (data.synced) {
        toast.success(`Synced with Google Meet (${data.verifiedCount ?? 0} verified).`);
        onSynced();
      } else if (data.reason) {
        toast.info(data.reason);
      }
    } catch {
      toast.error("Could not reach the server.");
    } finally {
      setSyncing(false);
    }
  };

  const badgeFor = (status: string) => {
    if (status === "verified_joined") return <Badge tone="brand">Verified joined</Badge>;
    if (status === "verified_left") return <Badge tone="brand">Verified · left</Badge>;
    if (status === "redirected") return <Badge tone="warn">Redirected (unverified)</Badge>;
    return <Badge>Requested</Badge>;
  };

  return (
    <div className="rounded-xl border border-line bg-surface p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Google Meet joins</p>
          <p className="text-xs text-muted">{joins.length} initiated via Code Citadel</p>
        </div>
        <Button type="button" size="sm" variant="secondary" disabled={syncing} onClick={sync}>
          <RefreshCw className={cx("size-3.5", syncing && "animate-spin")} aria-hidden />
          {syncing ? "Syncing..." : "Sync Meet"}
        </Button>
      </div>
      {note && <p className="rounded-lg bg-sunken px-2.5 py-2 text-xs text-muted">{note}</p>}
      {joins.length > 0 ? (
        <ul className="divide-y divide-line text-xs">
          {joins.map((j) => (
            <li key={j.student} className="flex items-center justify-between gap-2 py-2">
              <span className="truncate font-medium text-ink">{j.name}</span>
              {badgeFor(j.status)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted">No students have launched Google Meet from Code Citadel yet.</p>
      )}
    </div>
  );
}
