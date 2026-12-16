import { isReady, SUBJECTS } from "@/lib/notes";
import { bodyFor } from "@/lib/notes-body";
import { notesText } from "@/lib/notes-text";
import { AUTHOR, SITE_URL } from "@/lib/site";

export const dynamic = "force-static", dynamicParams = false;
export const generateStaticParams = () => SUBJECTS.filter(isReady).map((s) => ({ subject: `${s.slug}.txt` }));

/** One subject's finished notes as plain text, each chapter with the address to quote. Search engines are pointed to the real page. */
export async function GET(_req: Request, { params }: { params: Promise<{ subject: string }> }) {
  const { subject } = await params, s = SUBJECTS.find((x) => `${x.slug}.txt` === subject);
  if (!s) return new Response("Not found", { status: 404 });
  const chapters = s.chapters.flatMap((c) => { const body = bodyFor(s.slug, c.slug); return body ? [`## ${c.title}\n\nSource: ${SITE_URL}/notes/${s.slug}/${c.slug}\n\n${c.about ? `> ${c.about}\n\n` : ""}${notesText(body.blocks, s.slug)}`] : []; });
  const text = `# ${s.name} notes for beginners\n\nWritten by ${AUTHOR.name} for The Prime Step, Indore. Free to read at ${SITE_URL}/notes/${s.slug}. Please link to the chapter when you use it.\n\n${chapters.join("\n\n")}\n`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8", Link: `<${SITE_URL}/notes/${s.slug}>; rel="canonical"` } });
}
