import { createHash } from "node:crypto";
import { beforeEach, expect, test } from "vitest";
import { videoPass, videoUrl } from "@/lib/cloud-photos";
import { clock, videoProblem } from "@/lib/video";

beforeEach(() => { process.env.CLOUDINARY_URL = "cloudinary://123:secret@demo"; });
const file = (mb: number, type = "video/mp4") => ({ size: mb * 1024 * 1024, type });

test("a video can be a minute and a half, and a longer or heavier one says why not", () => {
  expect(videoProblem(file(20), 90.4)).toBe("");
  expect(videoProblem(file(20), 125)).toContain("2:05");
  expect(videoProblem(file(140), 60)).toContain("140 MB");
  expect(videoProblem(file(1, "image/png"), null)).toBe("That isn't a video.");
  expect(videoProblem(file(20), null)).toBe("");
  expect([clock(5), clock(90)]).toEqual(["0:05", "1:30"]);
});

test("the pass is for one private video, can't replace one, and never carries the secret", () => {
  const { url, fields } = videoPass("abc");
  expect(url).toBe("https://api.cloudinary.com/v1_1/demo/video/upload");
  expect(fields).toMatchObject({ public_id: "codecitadel/abc", type: "authenticated", overwrite: "false", api_key: "123" });
  expect(JSON.stringify(fields)).not.toContain("secret");
  const { signature, api_key: _, ...signed } = fields;
  expect(signature).toBe(createHash("sha1").update(Object.keys(signed).sort().map((k) => `${k}=${signed[k]}`).join("&") + "secret").digest("hex"));
  expect(videoUrl("abc")).toMatch(/^https:\/\/res\.cloudinary\.com\/demo\/video\/authenticated\/s--[\w-]{8}--\/.*\/codecitadel\/abc\.mp4$/);
});
