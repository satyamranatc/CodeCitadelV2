import { expect, it } from "vitest";
import { MAX_POST_IMAGES } from "@/lib/post-format";
import { MAX_PHOTO } from "@/lib/sent-photo";
import config from "../next.config";

/** Next.js refuses anything larger before our own code runs, and the student only reads that the server couldn't be reached. */
it("lets a post with as many photos as it may have through", () => {
  const limit = config.experimental?.serverActions?.bodySizeLimit; expect(limit).toMatch(/^\d+mb$/);
  const longest = MAX_POST_IMAGES * Math.ceil(MAX_PHOTO / 3) * 4 + 20_000; expect(parseInt(String(limit)) * 1024 * 1024).toBeGreaterThan(longest);
  // Vercel itself takes no more than 4.5 MB.
  expect(parseInt(String(limit))).toBeLessThanOrEqual(4);
});
