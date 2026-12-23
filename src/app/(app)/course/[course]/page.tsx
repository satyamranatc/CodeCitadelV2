import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackToManage } from "@/components/manage-view";
import { CertificateSection } from "@/components/path/certificate";
import { KeyPeek } from "@/components/path/keyboard";
import { PathMapView } from "@/components/path/map";
import { ShelfView } from "@/components/path/shelf";
import { RoadArt } from "@/components/roadmap-art";
import { Empty, PageHeader } from "@/components/ui";
import { EDITORS } from "@/lib/path/shelf";
import { isStaffRole } from "@/lib/rbac";
import { certificateState } from "@/server/certificates";
import { openLabs } from "@/server/labs";
import { journeys, mapOf, pathOf } from "@/server/path";
export async function generateMetadata({ params }: PageProps<"/course/[course]">): Promise<Metadata> { const { course } = await params; return { title: course === EDITORS.id ? EDITORS.name : (pathOf(course)?.name ?? "Course") }; }

/** The map of one course with levels. */
export default async function CourseMap({ params }: PageProps<"/course/[course]">) {
  const { course } = await params, shelf = course === EDITORS.id, user = await openLabs(), p = pathOf(course);
  if (!p && !shelf) notFound();
  if (!user) return <><PageHeader title={p?.name ?? EDITORS.name} art={<RoadArt name={p?.art ?? "editor"} />} /><Empty title="Courses are closed during your exam">They open again as soon as you submit.</Empty></>;
  const back = isStaffRole(user.role) && <BackToManage href="/learn" />;
  if (!p) return <>{back}<ShelfView list={(await journeys(user)).filter((w) => EDITORS.has.includes(w.id))} /></>;
  const [map, certificate] = await Promise.all([mapOf(user, p), certificateState(user, p)]);
  return <>{back}<PathMapView p={map} end={<CertificateSection p={map} c={certificate} />}>{p.id === "shortcuts" && <KeyPeek />}</PathMapView></>;
}
