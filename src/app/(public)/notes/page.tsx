import type { Metadata } from "next";
import { NotesList } from "@/components/notes-list";
import { isNonIt, SUBJECTS } from "@/lib/notes";
import { seo } from "@/lib/seo";

export const metadata: Metadata = seo({ path: "/notes", title: "Programming Notes by Subject and Chapter", description: `Free programming notes from The Prime Step, arranged by chapter: Python, Java, C, C++, web development, SQL, Power BI, AI, DevOps and more. ${SUBJECTS.filter((s) => !isNonIt(s)).length} subjects, no sign-in.` });

export default function Notes() { return <NotesList />; }
