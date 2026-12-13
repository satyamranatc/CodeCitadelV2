// Puts the face tracker's engine where the site can serve it. It runs before every build, so 15 MB isn't kept in git.
import { copyFileSync, mkdirSync } from "node:fs";
const to = "public/vision/1.4.0";
mkdirSync(to, { recursive: true });
for (const f of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) copyFileSync(`node_modules/@mediapipe/tasks-vision/wasm/${f}`, `${to}/${f}`);
