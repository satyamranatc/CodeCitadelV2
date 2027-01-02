"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, runWithPermission, UserError, zId, zOptional, zText } from "@/lib/action";
import { ANSWER_TEXT, HELP_FROM, HELP_IDS, isOpen, LETTER_KIND_IDS, LETTER_TEXT, LETTER_TITLE, LETTER_TOPIC_IDS, LETTERS_A_DAY, NOTE_TEXT, type LetterState } from "@/lib/letters";
import { deed } from "@/lib/log";
import { Letter } from "@/lib/models";
import { aiDay, dayLimit, rateLimit } from "@/lib/rate-limit";
import type { LetterDoc } from "@/lib/types";
import { inExam } from "../community";
import { helpWithLetter } from "../letter-help";
import { officePeople } from "../letters";
import { joinFirst, needsClass } from "../once";
import { push } from "../push";

const gone = () => new UserError("That isn’t here any more. Reload the page.");
const office = () => revalidatePath("/desk", "layout"), student = () => revalidatePath("/suggestions", "layout");

export async function sendLetter(input: unknown) {
  const schema = z.object({ /** Made on the page, so a second press after a lost answer can't send it twice. */ id: zId, kind: z.enum(LETTER_KIND_IDS, "Choose what it is."), topic: z.enum(LETTER_TOPIC_IDS, "Choose what it is about."), title: zText(LETTER_TITLE, "A title"), text: zText(LETTER_TEXT, "The message") });
  return run(["student"], schema, input, async ({ id, ...d }, user) => {
    if (await needsClass(user)) throw new UserError(joinFirst("write to the office"));
    const sent = { message: "Sent. You can follow it here.", data: { id } };
    if (await Letter.exists({ _id: id, by: user.id })) return sent;
    await dayLimit("letter", user.id, LETTERS_A_DAY, `You sent ${LETTERS_A_DAY} today. Write again tomorrow, or call the office if it can’t wait.`);
    await Letter.create({ _id: id, ...d, by: user.id, state: "sent", lastAt: new Date() } as object);
    // Something about safety shouldn't wait until somebody opens the inbox. What it says stays inside.
    if (d.topic === "safety") push(officePeople, { title: "A student wrote about safety", body: "Open the inbox to read it.", href: `/desk/inbox/${id}`, channel: "reminders", tag: `letter:${id}`, card: true, browserOnly: true });
    student(); office();
    return sent;
  });
}
/** The student says more, or says that it isn't solved after all. */
export async function writeBack(input: unknown) {
  return run(["student"], z.object({ id: zId, text: zText(ANSWER_TEXT, "Your message") }), input, async ({ id, text }, user) => {
    await rateLimit("letter-back", user.id, 20, 3600);
    const row = await Letter.findOne({ _id: id, by: user.id }).select("state").lean<LetterDoc>(); if (!row) throw gone();
    const again = !isOpen(row.state), at = new Date();
    await Letter.updateOne({ _id: id, by: user.id }, { $push: { steps: { by: user.id, office: false, text, at, ...(again && { to: "seen" }) } }, $set: { waits: true, news: false, lastAt: at, ...(again && { state: "seen" }) }, ...(again && { $unset: { doneAt: 1 } }) } as object);
    student(); office();
    return { message: again ? "It’s open again. The office will look at it." : "Sent" };
  });
}
/** Only while nobody has read it. After that it is part of a talk, and the other side needs to see what it answered. */
export async function takeBack(input: unknown) {
  return run(["student"], z.object({ id: zId }), input, async ({ id }, user) => {
    if (!(await Letter.deleteOne({ _id: id, by: user.id, state: "sent" } as object)).deletedCount) throw new UserError("The office has opened it already, so it can’t be taken back. You can write to them below it.");
    student(); office();
    return { message: "Taken back. Nobody read it." };
  });
}
/** The student has the answer in front of them. */
export async function sawAnswer(input: unknown) {
  return run(["student"], z.object({ id: zId }), input, async ({ id }, user) => { if ((await Letter.updateOne({ _id: id, by: user.id, news: true }, { $set: { news: false } }, { timestamps: false })).modifiedCount) student(); });
}
/** Writes it better for them. Nothing is sent or kept: it comes back to the page it was asked from. */
export async function helpMeWrite(input: unknown) {
  const schema = z.object({ help: z.enum(HELP_IDS), kind: z.enum(LETTER_KIND_IDS), topic: z.union([z.literal(""), z.enum(LETTER_TOPIC_IDS)]), title: zOptional(LETTER_TITLE), text: z.string().trim().min(HELP_FROM, "Write a few words first.").max(LETTER_TEXT) });
  return run(["student"], schema, input, async (d, user) => {
    if (await inExam(user)) throw new UserError("The AI is closed to you until your exam ends. You can still send your own words.");
    if (await needsClass(user)) throw new UserError(joinFirst("write to the office"));
    await rateLimit("letter-help", user.id, 8, 300);
    await dayLimit("letter-help", user.id, 20, "The AI helped you 20 times today. You can still send your own words."); await aiDay(user.id);
    return { data: await helpWithLetter(d) };
  });
}

/* The office's side. */
/** Somebody in the office has it open, and the student sees that. */
export async function openLetter(input: unknown) {
  return runWithPermission(["letters:manage"], z.object({ id: zId }), input, async ({ id }, user) => {
    const at = new Date();
    if ((await Letter.updateOne({ _id: id, state: "sent" } as object, { $set: { state: "seen", waits: true }, $push: { steps: { by: user.id, office: true, text: "", to: "seen", at } } } as object)).modifiedCount) office();
  });
}
/** An answer, a new state, or both in one go. */
export async function answerLetter(input: unknown) {
  const schema = z.object({ id: zId, text: zOptional(ANSWER_TEXT), to: z.union([z.literal(""), z.enum(["working", "solved", "closed"])]) });
  return runWithPermission(["letters:manage"], schema, input, async ({ id, text, to }, user) => {
    const row = await Letter.findById(id).select("state by answeredAt").lean<LetterDoc>(); if (!row) throw gone();
    const next = to && to !== row.state ? to : undefined;
    if (!text && !next) throw new UserError(to ? "It is marked like that already." : "Write an answer first.");
    if (next === "closed" && !text) throw new UserError("Tell the student why it is closed.");
    // An answer to something new also means that somebody has read it.
    const state: LetterState = next ?? (row.state === "sent" ? "seen" : row.state), at = new Date(), done = Boolean(next && !isOpen(next));
    await Letter.updateOne({ _id: id }, { $push: { steps: { by: user.id, office: true, text, at, ...(next && { to: next }) } }, $set: { state, waits: false, news: true, lastAt: at, ...(!row.answeredAt && { answeredAt: at }), ...(done && { doneAt: at }) }, ...(next === "working" && { $unset: { doneAt: 1 } }) } as object);
    // The title may be something private, and this can light up on a screen others see.
    push([row.by], { title: next === "solved" ? "The office solved something you wrote about" : text ? "The office answered you" : "The office is working on something you wrote about", body: "Open CodeCitadel to read it.", href: `/suggestions/${id}`, channel: "messages", tag: `letter:${id}`, card: true, browserOnly: true });
    office(); student();
    return { message: next === "solved" ? "Marked as solved. The student can see it." : next === "closed" ? "Closed. The student can read why." : next === "working" && !text ? "The student sees that you are working on it" : "Answer sent" };
  });
}
/** Only the office reads this. */
export async function saveNote(input: unknown) {
  return runWithPermission(["letters:manage"], z.object({ id: zId, note: zOptional(NOTE_TEXT) }), input, async ({ id, note }) => {
    if (!(await Letter.updateOne({ _id: id }, { $set: { note } }, { timestamps: false })).matchedCount) throw gone();
    office();
    return { message: "Note saved" };
  });
}
/** Only The Architect, so a complaint about the office can't disappear in the office. */
export async function deleteLetter(input: unknown) {
  return run(["admin"], z.object({ id: zId }), input, async ({ id }, user) => {
    const row = await Letter.findOneAndDelete({ _id: id }).lean<LetterDoc>();
    if (row) await deed(user, `deleted a ${row.kind} from a student: ${row.title}`);
    office(); student();
    return { message: "Deleted" };
  });
}
