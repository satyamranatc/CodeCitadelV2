import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackToManage } from "@/components/manage-view";
import { PathMapView } from "@/components/path/map";
import { RoadArt } from "@/components/roadmap-art";
import { Empty, PageHeader } from "@/components/ui";
import { openLabs } from "@/server/labs";
import { mapOf, pathOf } from "@/server/path";
export async function generateMetadata({ params }: PageProps<"/course/[course]">): Promise<Metadata> { return { title: pathOf((await params).course)?.name ?? "Course" }; }

/** The map of one course with levels. */
export default async function CourseMap({ params }: PageProps<"/course/[course]">) {
  const user = await openLabs(), p = pathOf((await params).course);
  if (!p) notFound();
  if (!user) return <><PageHeader title={p.name} art={<RoadArt name={p.art} />} /><Empty title="Courses are closed during your exam">They open again as soon as you submit.</Empty></>;
  return <>{user.role !== "student" && <BackToManage href="/learn" />}<PathMapView p={await mapOf(user, p)} /></>;
}
