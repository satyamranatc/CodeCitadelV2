import { z } from "zod";
import { zId } from "@/lib/action";

export const pulseSchema = z.object({
  deviceId: z.string().min(8).max(64),
  current: z.number().int().min(0).max(1000).default(0),
  answers: z.array(z.object({
    questionId: zId, selected: z.enum(["A", "B", "C", "D", "E"]).nullish(),
    code: z.string().max(50_000).optional(), marked: z.boolean().optional(),
  })).max(300).default([]),
  signals: z.array(z.object({
    type: z.string().max(40), agoMs: z.number().min(0).max(3_600_000).catch(0),
    durationMs: z.number().min(0).max(3_600_000).catch(0), detail: z.string().max(200).default(""),
  })).max(100).default([]),
});
