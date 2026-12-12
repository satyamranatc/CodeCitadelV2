import { defineConfig, mergeConfig } from "vitest/config";
import base from "./vitest.config.ts";
/** Service tests against a real local MongoDB. They use their own database and drop it. */
export default mergeConfig(base, defineConfig({ test: { include: ["tests/**/*.dbtest.ts"], fileParallelism: false } }));
