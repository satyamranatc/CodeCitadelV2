import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { ClassFile } from "@/lib/models";
import { dropFilesOf, dropForgotten, filesToPost, keepClassFile } from "@/server/class-files";

vi.mock("@/lib/cloud-photos", () => ({ cloudPhotos: () => null, putFile: vi.fn(), putPhoto: vi.fn(), dropFile: vi.fn(), dropPhoto: vi.fn() }));
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
beforeEach(() => ClassFile.deleteMany({}));
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

const batch = new Types.ObjectId(), teacher = String(new Types.ObjectId()), about = { name: "a/b  notes.pdf", width: 0, height: 0 };
const pdf = Buffer.concat([Buffer.from("%PDF-1.7"), Buffer.alloc(200, 32)]);
test("a file is judged by its first bytes, not by its name", async () => {
  await expect(keepClassFile(batch, teacher, Buffer.alloc(300, 77), { ...about, name: "homework.pdf" })).rejects.toThrow("Only photos and PDFs");
  await expect(keepClassFile(batch, teacher, Buffer.concat([pdf, Buffer.alloc(4 * 1024 * 1024)]), about)).rejects.toThrow("bigger than 4 MB");
  expect(await keepClassFile(batch, teacher, pdf, about)).toMatchObject({ kind: "pdf", name: "a b notes.pdf", bytes: pdf.length });
});
test("only the teacher who added a file can post it, and only in that class", async () => {
  const { id } = await keepClassFile(batch, teacher, pdf, about);
  await expect(filesToPost(batch, String(new Types.ObjectId()), [id])).rejects.toThrow("didn't arrive");
  await expect(filesToPost(new Types.ObjectId(), teacher, [id])).rejects.toThrow("didn't arrive");
  expect(await filesToPost(batch, teacher, [id])).toMatchObject([{ id, kind: "pdf" }]);
});
test("files go with their announcement, and ones never posted go after a day", async () => {
  const [a, b, c] = await Promise.all([1, 2, 3].map(() => keepClassFile(batch, teacher, pdf, about)));
  await ClassFile.updateOne({ _id: a!.id }, { posted: true });
  await ClassFile.collection.updateMany({ _id: { $in: [a!, b!].map((x) => new Types.ObjectId(x.id)) } }, { $set: { createdAt: new Date(Date.now() - 2 * 86_400_000) } });
  await dropForgotten();
  expect((await ClassFile.find().lean()).map((f) => String(f._id)).sort()).toEqual([a!.id, c!.id].sort());
  await dropFilesOf({ files: [a!] } as never);
  expect(await ClassFile.countDocuments()).toBe(1);
});
