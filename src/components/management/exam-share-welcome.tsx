"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Modal } from "@/components/client";
import { Check, Share } from "@/components/icons";
import { Button } from "@/components/ui";
import { plural } from "@/lib/format";

/** A link to this report for others in management. A phone opens its own share sheet, a computer copies the link. */
export function ShareReportButton({ examId, examTitle, senderName }: { examId: string; examTitle: string; senderName: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const by = senderName.trim().slice(0, 40), url = `${window.location.origin}/management/exams/${examId}?${new URLSearchParams({ shared: "1", ...(by && { by }) })}`, card = { title: `${examTitle}, exam report`, text: `How ${examTitle} went, on CodeCitadel.`, url };
    if (window.matchMedia("(pointer: coarse)").matches && typeof navigator.share === "function") {
      try { return await navigator.share(card); } catch (e) { if ((e as { name?: string })?.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); setCopied(true); toast.success("Link copied. Only management can open it."); setTimeout(() => setCopied(false), 2000); } catch { toast.error("The link could not be copied."); }
  };
  return <Button variant="secondary" onClick={share}>{copied ? <Check /> : <Share />}{copied ? "Copied" : "Share"}</Button>;
}

/** What somebody sees first who opened a shared link: who sent it, and the exam in three numbers. */
export function ManagerWelcomeOverlay({ recipientName, sharedBy, examTitle, subject, teacherName, avgScore, passRate, studentCount }: { recipientName: string; sharedBy?: string; examTitle: string; subject: string; teacherName: string; avgScore: number | null; passRate: number | null; studentCount: number }) {
  const [open, setOpen] = useState(true), first = recipientName.trim().split(/\s+/)[0], from = sharedBy?.trim().slice(0, 40);
  // The address loses its "shared", so loading the page again does not greet twice.
  const close = () => { setOpen(false); try { window.history.replaceState(null, "", window.location.pathname); } catch { /* Not allowed in some in-app browsers. The greeting is then shown again, which does no harm. */ } };
  return (
    <Modal open={open} onOpenChange={(o) => !o && close()} title={first ? `Welcome, ${first}` : "Welcome"}>
      <p className="-mt-3 text-muted">{from ? `${from} shared an exam report with you.` : "Somebody shared an exam report with you."}</p>
      <div className="mt-5 rounded-2xl bg-sunken p-5"><p className="text-lg font-semibold break-words">{examTitle}</p><p className="text-muted">{subject}, by {teacherName}</p>
        <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3">{[[avgScore === null ? "None yet" : `${avgScore}%`, "average"], [passRate === null ? "None yet" : `${passRate}%`, "passed"], [String(studentCount), plural(studentCount, "student").replace(/^\d+ /, "")]].map(([n, what]) => <div key={what} className="flex flex-col-reverse"><dt className="text-sm text-muted">{what}</dt><dd className="num text-2xl font-semibold [font-stretch:112%]">{n}</dd></div>)}</dl></div>
      <div className="mt-6 flex justify-end max-sm:*:flex-1"><Button onClick={close}>Open the report</Button></div>
    </Modal>
  );
}
