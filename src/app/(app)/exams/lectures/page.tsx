import { redirect } from "next/navigation";

export default async function OldLecturesRedirect({ searchParams }: PageProps<"/exams/lectures">) {
  const sp = await searchParams;
  const cls = typeof sp.class === "string" ? sp.class : "";
  redirect(cls ? `/lectures?class=${encodeURIComponent(cls)}` : "/lectures");
}
