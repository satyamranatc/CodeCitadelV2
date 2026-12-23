import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NotesList } from "@/components/notes-list";
import { isNonIt, isReady, NON_IT_PATH, NON_IT_READY, SUBJECTS } from "@/lib/notes";
import { seo } from "@/lib/seo";

const names = SUBJECTS.filter((s) => isNonIt(s) && isReady(s)).map((s) => s.name).join(" and ");
export const metadata: Metadata = NON_IT_READY ? seo({ path: NON_IT_PATH, title: `${names} Notes for Beginners`, description: `Free ${names} notes from The Prime Step, arranged by chapter. Simple English, exact steps and no sign-in. No programming needed.` }) : {};

export default function NonItNotes() { if (!NON_IT_READY) notFound(); return <NotesList nonIt />; }
