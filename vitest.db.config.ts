import { defineConfig, mergeConfig } from "vitest/config";
import base from "./vitest.config.ts";
/** Service tests against a real local MongoDB. They use their own database and drop it. Making the indexes can take a while on a busy computer, so each has 20 seconds. */
export default mergeConfig(base, defineConfig({ test: { include: ["tests/**/*.dbtest.ts"], fileParallelism: false, testTimeout: 20_000 } }));
