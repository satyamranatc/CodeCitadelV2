import { LEARNING } from "./ai-maths-learning";
import { NETWORKS } from "./ai-maths-networks";
import type { Path } from "./types";

/** From the price of an auto ride to a language model. Every sum is worked out again by tests/maths.test.ts, and every program was run by scripts/check-ai-maths.ts. */
export const AI_MATHS: Path = {
  id: "ai-maths", name: "The Maths of AI", art: "robot", line: "From an auto fare to a language model",
  about: "How can a machine learn to predict something? Begin with four auto receipts and a line. End inside a transformer. You work out every sum by hand first, then in Python. School maths is enough, and we go through it again on the way.",
  levels: [...LEARNING, ...NETWORKS],
};
