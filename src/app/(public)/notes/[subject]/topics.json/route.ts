import { topicsOf, wordsOf, type TopicIndex } from "@/lib/find-topics";
import { SUBJECTS } from "@/lib/notes";
import { bodyFor } from "@/lib/notes-body";

export const dynamic = "force-static", dynamicParams = false;
export const generateStaticParams = () => SUBJECTS.map((s) => ({ subject: s.slug }));

/** Every heading of one subject, for the search on its pages. Made once at build time, and fetched only when somebody begins to search. */
export async function GET(_req: Request, { params }: { params: Promise<{ subject: string }> }) {
  const { subject } = await params, s = SUBJECTS.find((x) => x.slug === subject); if (!s) return new Response("Not found", { status: 404 });
  const bodies = s.chapters.map((c) => (c.body ? bodyFor(s.slug, c.slug)?.blocks : undefined) ?? c.covers.map((text) => ({ t: "h2" as const, text })));
  const index: TopicIndex = { words: wordsOf(bodies), chapters: s.chapters.map((c, i) => ({ slug: c.slug, title: c.title, ...(c.body ? {} : { soon: true as const }), topics: topicsOf(bodies[i]!) })) };
  return Response.json(index, { headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400", "X-Robots-Tag": "noindex" } });
}
