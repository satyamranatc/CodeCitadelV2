import { z } from "zod";
import { UserError } from "./action";

export const MAX_PHOTO = 200_000;
/** A photo as the browser sends it, already made smaller there. */
export const zPhoto = z.object({ data: z.string().max(280_000, "That photo is too large."), width: z.number().int().min(1).max(4000), height: z.number().int().min(1).max(4000) });
export type SentPhoto = z.output<typeof zPhoto>;
/** The photo as bytes, once it is sure to be a JPEG. */
export function photoBytes(image: SentPhoto) {
  const data = Buffer.from(image.data, "base64");
  if (data.length > MAX_PHOTO || data.length < 100 || data[0] !== 0xff || data[1] !== 0xd8 || data[2] !== 0xff) throw new UserError("That photo couldn't be read. Try another one.");
  return data;
}
