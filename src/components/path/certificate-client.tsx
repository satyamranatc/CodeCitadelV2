"use client";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, Lock, RefreshCw } from "../icons";
import { Button, cx } from "../ui";

/**
 * The marked picture from the server. Not dragging or saving it is only a polite "not yet": anything on a screen can be copied, so the
 * picture itself holds nothing worth copying.
 */
export function CertificatePreview({ course, name, locked }: { course: string; name: string; locked: boolean }) {
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading"), [go, setGo] = useState(0);
  // The picture may have come, or failed, before this code was running.
  const seen = useCallback((el: HTMLImageElement | null) => { if (el?.complete) setState(el.naturalWidth ? "ready" : "failed"); }, []);
  return (
    <div className="relative aspect-[842/595] overflow-hidden rounded-lg bg-white shadow-[0_18px_40px_-24px_rgb(15_23_42/0.45)] ring-1 ring-line select-none print:hidden" onContextMenu={(e) => e.preventDefault()}>
      {state === "failed" ? <div role="status" className="grid size-full place-content-center justify-items-center gap-3 bg-surface p-4 text-center"><p>The preview didn’t load.</p><Button variant="secondary" size="sm" onClick={() => { setState("loading"); setGo(go + 1); }}><RefreshCw aria-hidden />Try again</Button></div> : <>
        {/* eslint-disable-next-line @next/next/no-img-element -- made for one person, so it must not go through the shared image cache */}
        <img key={go} ref={seen} src={`/api/certificates/${course}/preview${go ? `?try=${go}` : ""}`} width={760} height={537} draggable={false} alt={`A small preview of the ${name} certificate, marked Preview`} onLoad={() => setState("ready")} onError={() => setState("failed")} className={cx("size-full transition-opacity duration-300 [-webkit-touch-callout:none]", state === "loading" && "opacity-0")} />
        {state === "loading" && <div role="status" className="absolute inset-0 animate-pulse bg-sunken motion-reduce:animate-none"><span className="sr-only">Loading the preview</span></div>}
        {state === "ready" && locked && <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-[#0f172a] px-3 py-1.5 text-sm font-medium text-white sm:right-4 sm:bottom-4"><Lock aria-hidden className="size-4" />Locked</span>}
      </>}
    </div>
  );
}

export function DownloadCertificate({ course, name }: { course: string; name: string }) {
  const [busy, setBusy] = useState(false), [wrong, setWrong] = useState(""), router = useRouter();
  async function download() {
    setBusy(true); setWrong("");
    try {
      const r = await fetch(`/api/certificates/${course}`, { method: "POST" });
      if (!r.ok) { setWrong(((await r.json().catch(() => null)) as { message?: string } | null)?.message ?? "The certificate couldn’t be made. Try again in a minute."); return; }
      const url = URL.createObjectURL(await r.blob()), a = Object.assign(document.createElement("a"), { href: url, download: /filename="([^"]+)"/.exec(r.headers.get("content-disposition") ?? "")?.[1] ?? `${name} certificate.pdf` });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60_000); // some phones read the file only after a moment
      toast.success("Your certificate is downloaded"); router.refresh();
    } catch { setWrong("Couldn’t reach the server. Check your connection and try again."); } finally { setBusy(false); }
  }
  return <><Button className="mt-6 self-start max-sm:w-full" disabled={busy} aria-busy={busy} onClick={() => void download()}><ArrowDown aria-hidden />{busy ? "Making your certificate" : "Download certificate"}</Button><p role="alert" className={cx("text-danger", wrong && "mt-3")}>{wrong}</p></>;
}
