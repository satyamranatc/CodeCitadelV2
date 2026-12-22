import type { Metadata } from "next";
import { isValidObjectId } from "mongoose";
import { notFound, redirect } from "next/navigation";
import { FollowButton } from "@/components/community";
import { FullReport } from "@/components/full-report";
import { PrintButton } from "@/components/print-button";
import { connectDb } from "@/lib/db";
import { Member, User } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { MemberDoc, UserDoc } from "@/lib/types";
import { classForPage } from "@/server/classes";
export const metadata: Metadata = { title: "Student report" };

/** A teacher's view of one student in their class: the same report the student sees. Code, posts and interview answers stay out of it. */
export default async function StudentReport({ params, searchParams }: PageProps<"/classes/[id]/people/[student]">) {
  const user = await requirePageUser(), { id, student } = await params, { subject } = await searchParams;
  const [{ batch, canTeach, looking }, u, me] = await Promise.all([
    classForPage(id, user, true),
    isValidObjectId(student) ? connectDb().then(() => User.findById(student).select("name email photo photoHidden rollNumber class").lean<UserDoc>()) : null,
    Member.findById(user.id).select("following").lean<MemberDoc>(),
  ]);
  if (!canTeach && !looking) redirect(`/classes/${id}/people`);
  if (!isValidObjectId(student) || !batch.students.some((s) => String(s) === student)) notFound();
  if (!u) notFound();
  const isFollowed = Boolean(me?.following.some((f) => String(f) === student));
  return <><div className="mb-5 flex flex-wrap items-center justify-end gap-2">{student !== user.id && <FollowButton id={student} on={isFollowed} size="sm" />}<PrintButton /></div><FullReport own={false} base={`/classes/${id}/people/${student}`} subject={typeof subject === "string" ? subject : undefined}
    student={{ id: student, name: u.name, email: u.email, photo: u.photo ?? "", photoHidden: Boolean(u.photoHidden), role: "student", approved: true, rollNumber: u.rollNumber ?? "", className: u.class ?? "" }} /></>;
}
