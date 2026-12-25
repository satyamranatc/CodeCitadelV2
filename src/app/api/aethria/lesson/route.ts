import { z } from "zod";
import { api, UserError } from "@/lib/action";
import { requireUser } from "@/lib/session";
import { inExam } from "@/server/community";
import { lessonAbout, lessonAt } from "@/server/lesson";

const schema = z.object({ q: z.string().trim().max(120).default(""), id: z.string().trim().max(80).default("") });
/** A lesson for Aethria's board, made from our own notes and algorithms. It asks no AI and looks nothing up except who is there, and the browser keeps it for a day. */
export async function GET(req: Request) {
  const r = await api(async () => {
    const user = await requireUser(); if (await inExam(user)) throw new UserError("Aethria is waiting outside until your exam ends.");
    const { q, id } = schema.parse(Object.fromEntries(new URL(req.url).searchParams)); return { lesson: id ? lessonAt(id) : q ? lessonAbout(q) : null };
  });
  if (r.ok) r.headers.set("Cache-Control", "private, max-age=86400"); return r;
}
