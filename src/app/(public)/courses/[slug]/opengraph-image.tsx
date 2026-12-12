import { COURSES, courseFor, sizeOf } from "@/lib/courses";
import { ogCard, size } from "@/lib/og";
export { size };
export const alt = "Course syllabus from CodeCitadel", contentType = "image/png";
export const generateStaticParams = () => COURSES.map(({ slug }) => ({ slug }));
export default async function Image({ params }: { params: Promise<{ slug: string }> }) { const c = courseFor((await params).slug)!; return ogCard(c.h1, sizeOf(c)); }
