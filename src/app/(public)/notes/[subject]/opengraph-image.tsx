import { notesFor, SUBJECTS } from "@/lib/notes";
import { ogCard, size } from "@/lib/og";
export { size };
export const alt = "Programming notes from CodeCitadel", contentType = "image/png";
export const generateStaticParams = () => SUBJECTS.map((s) => ({ subject: s.slug }));
export default async function Image({ params }: { params: Promise<{ subject: string }> }) { const s = notesFor((await params).subject)!; return ogCard(`${s.name} notes`, `${s.chapters.length} chapters`); }
