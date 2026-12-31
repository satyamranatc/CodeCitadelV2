import type { Metadata } from "next";
import { ClassCodes } from "@/components/class-codes";
import { RoadArt } from "@/components/roadmap-art";
import { PageHeader } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { requirePagePermission } from "@/lib/session";
import { classCodes } from "@/server/share";

export const metadata: Metadata = { title: "Class codes" };

export default async function ShareCodes() {
  const user = await requirePagePermission("announcements:official"); await connectDb();
  return (
    <>
      <PageHeader title="Class codes" art={<RoadArt name="cup" />} lead="Press a code to copy it. A student types it under Classes to join." />
      <ClassCodes classes={await classCodes(user)} />
    </>
  );
}
