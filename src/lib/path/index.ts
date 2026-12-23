import "server-only";
import { AI_MATHS } from "./ai-maths";
import { COA } from "./coa";
import { GIT } from "./git-course";
import { NETWORKING } from "./networking";
import { SHORTCUTS } from "./shortcuts";
import type { Path } from "./types";
import { VSCODE } from "./vscode";

/** Every course with levels. Only the server reads this file, because the answers of the tests are in it. */
export const PATHS: Path[] = [NETWORKING, GIT, COA, AI_MATHS, VSCODE, SHORTCUTS];
