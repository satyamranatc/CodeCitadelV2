import "server-only";
import type { LabFile } from "@/lib/labs";
import { Lab } from "@/lib/models";
import type { LabDoc } from "@/lib/types";
import { labHost, type LiveData } from "./live";

/** One person's code in the class lab, as it is now. `out` is what their last run printed. */
export interface LiveCode { user: string; files: LabFile[]; out: string; at: number; rev?: number }
export interface LiveCodes { key: string; codes: LiveCode[] }

/**
 * Code in the class lab saved after `since`: the teacher's for everybody, and every student's too for
 * the teacher. Copies are found by id, so this reads only the people in the class.
 */
export async function labCodes(data: LiveData, everyone: boolean, since = 0): Promise<LiveCode[]> {
  const lab = data.session.lab;
  if (!lab) return [];
  const people = [labHost(data.session), ...(everyone ? data.students.map((s) => String(s._id)) : [])];
  const rows = await Lab.find({ _id: { $in: people.map((p) => `${p}:${lab.key}`) }, ...(since && { updatedAt: { $gt: new Date(since) } }) }).select("files out rev updatedAt").lean<LabDoc[]>();
  return rows.map((r) => ({ user: r._id.split(":")[0]!, files: r.files.map(({ name, content }) => ({ name, content })), out: r.out ?? "", at: +new Date(r.updatedAt), ...(r.rev && { rev: r.rev }) }));
}
