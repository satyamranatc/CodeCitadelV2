import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  { rules: { "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", destructuredArrayIgnorePattern: "^_" }] } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Third-party code kept as published: the stageshow kit and its skill.
    "src/components/stage/**",
    ".claude/**",
    // The face tracker's engine, copied here from its package before each build.
    "public/vision/**",
    // React itself, packed by `npm run notes react` for the examples in the notes.
    "public/react-live.js",
    // And React with its warnings, for the React practice: `npm run practice:react -- --write`.
    "public/react-practice.js",
    // The phone app has its own packages and checks.
    "mobile/**",
    "desktop/**",
  ]),
]);

export default eslintConfig;
