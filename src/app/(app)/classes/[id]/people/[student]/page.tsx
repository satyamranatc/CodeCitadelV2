import type { Metadata } from "next";
import { isValidObjectId } from "mongoose";
import { notFound, redirect } from "next/navigation";
import { FullReport } from "@/components/full-report";
import { PrintButton } from "@/components/print-button";
import { connectDb } from "@/lib/db";
import { User } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { UserDoc } from "@/lib/types";
import { classForPage } from "@/server/classes";
export const metadata: Metadata = { title: "Student report" };

/** A teacher's view of one student in their class: the same report the student sees. Code, posts and interview answers stay out of it. */
export default async function StudentReport({ params, searchParams }: PageProps<"/classes/[id]/people/[student]">) {
  const user = await requirePageUser(), { id, student } = await params, { subject } = await searchParams;
  const [{ batch, canTeach }, u] = await Promise.all([classForPage(id, user), isValidObjectId(student) ? connectDb().then(() => User.findById(student).select("name email photo photoHidden rollNumber class").lean<UserDoc>()) : null]);
  if (!canTeach) redirect(`/classes/${id}/people`);
  if (!isValidObjectId(student) || !batch.students.some((s) => String(s) === student)) notFound();
  if (!u) notFound();
  return <><div className="mb-5 flex justify-end"><PrintButton /></div><FullReport own={false} base={`/classes/${id}/people/${student}`} subject={typeof subject === "string" ? subject : undefined}
    student={{ id: student, name: u.name, email: u.email, photo: u.photo ?? "", photoHidden: Boolean(u.photoHidden), role: "student", approved: true, rollNumber: u.rollNumber ?? "", className: u.class ?? "" }} /></>;
}
