import { ogCard, size } from "@/lib/og";
import { PRACTICE, practiceFor, problemsIn } from "@/lib/practice";
export { size };
export const alt = "Solved coding practice problems from CodeCitadel", contentType = "image/png";
export const generateStaticParams = () => PRACTICE.map(({ slug }) => ({ slug }));
export default async function Image({ params }: { params: Promise<{ slug: string }> }) { const p = practiceFor((await params).slug)!; return ogCard(p.h1, `${problemsIn(p).length} solved problems`); }
