import "server-only";
import { COA } from "./coa";
import { GIT } from "./git-course";
import { NETWORKING } from "./networking";
import type { Path } from "./types";

/** Every course with levels. Only the server reads this file, because the answers of the tests are in it. */
export const PATHS: Path[] = [NETWORKING, GIT, COA];
