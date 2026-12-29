import { describe, expect, it } from "vitest";
import {
  extractReflectionBody,
  inferDomainsForSource,
  isSubstantiveDiscussion,
  REFLECTION_DOMAINS,
  reflectionWords,
  selectReflectionCandidate,
  validateReflection,
  type RecommendationSource,
  type ReflectionMeta,
} from "@/lib/reflections";

const GOOD_BODY = `Knowing how to use a programming language is not the same as understanding computation.

A developer who understands binary representation, memory layout, logic gates and abstraction layers can reason about unfamiliar systems long after a specific syntax fades away. When something breaks in production, frameworks rarely explain why the machine behaved the way it did.

Tools keep changing every few years. Fundamental mental models compound across an entire career and let you diagnose problems from first principles instead of guessing.`;

const SOURCES: RecommendationSource[] = [
  {
    postId: "p1",
    title: "Code — Charles Petzold",
    type: "book",
    why: "Shows how logic gates become computers.",
    link: "",
    authorId: "arch",
    authorName: "Satyam Rana",
    fromArchitect: true,
  },
  {
    postId: "p2",
    title: "Ashtavakra Gita",
    type: "book",
    why: "Direct inquiry into awareness and self.",
    link: "",
    authorId: "arch",
    authorName: "Satyam Rana",
    fromArchitect: true,
  },
  {
    postId: "p3",
    title: "Ex Machina",
    type: "movie",
    why: "Explores Turing test, deception and machine intelligence.",
    link: "",
    authorId: "t1",
    authorName: "Teacher One",
    fromArchitect: false,
  },
  {
    postId: "p4",
    title: "An Unusual Custom Lecture on Distributed Consensus",
    type: "video",
    why: "Why clocks lie in distributed networks.",
    link: "https://example.com/consensus",
    authorId: "t1",
    authorName: "Teacher One",
    fromArchitect: false,
  },
];

describe("Aethria intellectual reflections — editorial & source validation", () => {
  it("accepts a mature, well-grounded reflection with or without a closing question", () => {
    const withQ = validateReflection(
      {
        title: "The Difference Between Knowing and Understanding",
        reflection: GOOD_BODY,
        domain: "engineering",
        label: "Original Reflection",
        sourceTitle: "Code — Charles Petzold",
        sourceType: "book",
        connection: "Petzold builds computing from relays up to operating systems, illustrating why fundamentals outlast syntax.",
        question: "If every high-level language disappeared tomorrow, what principles would still let you build software?",
      },
      { expectedSourceTitle: "Code — Charles Petzold", allowedDomains: REFLECTION_DOMAINS },
    );
    expect(withQ.ok).toBe(true);
    expect(withQ.issues).toEqual([]);

    const withoutQ = validateReflection({
      title: "Why Abstractions Leak Under Load",
      reflection: GOOD_BODY,
      domain: "engineering",
      label: "Inspired By",
      sourceTitle: "Code — Charles Petzold",
      sourceType: "book",
      connection: "Understanding lower layers clarifies why high-level abstractions behave unexpectedly.",
      question: "",
    });
    expect(withoutQ.ok).toBe(true);
  });

  it("rejects motivational clichés, fabricated quotations, scientific overclaims, and disabled domains", () => {
    const cliche = validateReflection({
      title: "Unlock Your True Potential Today",
      reflection: `${GOOD_BODY} Never give up and always believe in yourself.`,
      domain: "human",
      label: "Original Reflection",
      sourceTitle: "Man's Search for Meaning",
      sourceType: "book",
      connection: "A reflection on mindset and growth.",
    });
    expect(cliche.ok).toBe(false);
    expect(cliche.issues.some((i) => /cliché/i.test(i))).toBe(true);

    const fakeQuote = validateReflection({
      title: "On Systems",
      reflection: `${GOOD_BODY} Petzold famously said: "Every programmer must memorize binary gates before writing Python."`,
      domain: "engineering",
      label: "Inspired By",
      sourceTitle: "Code — Charles Petzold",
      sourceType: "book",
      connection: "Connects hardware basics to software intuition.",
    });
    expect(fakeQuote.ok).toBe(false);
    expect(fakeQuote.issues.some((i) => /quotation/i.test(i))).toBe(true);

    const sciClaim = validateReflection({
      title: "Simulation Hypothesis",
      reflection: `${GOOD_BODY} The Matrix scientifically proves that human perception is simulated code.`,
      domain: "civilization",
      label: "Inspired By",
      sourceTitle: "The Matrix",
      sourceType: "movie",
      connection: "Examines simulated perception in modern computing.",
    });
    expect(sciClaim.ok).toBe(false);
    expect(sciClaim.issues.some((i) => /scientific proof/i.test(i))).toBe(true);

    const disabledDomain = validateReflection(
      {
        title: "The Difference Between Knowing and Understanding",
        reflection: GOOD_BODY,
        domain: "philosophy",
        label: "Original Reflection",
        sourceTitle: "Ashtavakra Gita",
        sourceType: "book",
        connection: "Explores direct observation versus borrowed belief.",
      },
      { allowedDomains: ["engineering", "science"] },
    );
    expect(disabledDomain.ok).toBe(false);
    expect(disabledDomain.issues.some((i) => /disabled/i.test(i))).toBe(true);
  });

  it("prioritizes Architect recommendations, rotates sources, balances domains, and supports dynamic custom resources", () => {
    const first = selectReflectionCandidate(SOURCES, [], REFLECTION_DOMAINS)!;
    expect(first.source.fromArchitect).toBe(true);

    // After using p1 (engineering), the next pick should avoid p1 and favor the unused Architect source p2 (philosophy).
    const second = selectReflectionCandidate(
      SOURCES,
      [{ sourcePostId: "p1", sourceTitle: "Code — Charles Petzold", domain: "engineering", createdAt: new Date("2026-12-28T10:00:00Z") }],
      REFLECTION_DOMAINS,
    )!;
    expect(second.source.postId).toBe("p2");
    expect(second.domain).toBe("philosophy");

    // Works dynamically with arbitrary custom recommendation resources too.
    expect(inferDomainsForSource(SOURCES[3]!, REFLECTION_DOMAINS)[0]).toBe("engineering");
  });

  it("formats and extracts reflection body without duplicating title or question", () => {
    const meta: ReflectionMeta = {
      title: "The Difference Between Knowing and Understanding",
      domain: "engineering",
      label: "Original Reflection",
      sourceTitle: "Code — Charles Petzold",
      sourceType: "book",
      connection: "Fundamentals outlast frameworks.",
      question: "What principles would survive if every framework vanished?",
    };
    const stored = reflectionWords(meta, GOOD_BODY);
    expect(stored).toContain(meta.title);
    expect(stored).toContain(meta.question);
    expect(extractReflectionBody(stored, meta)).toBe(GOOD_BODY.trim());
  });

  it("distinguishes substantive student discussion from trivial reactions", () => {
    expect(isSubstantiveDiscussion("Nice!")).toBe(false);
    expect(isSubstantiveDiscussion("So true")).toBe(false);
    expect(isSubstantiveDiscussion("Good one")).toBe(false);
    expect(
      isSubstantiveDiscussion("When debugging memory leaks in Node, knowing how references stay reachable matters more than framework syntax."),
    ).toBe(true);
  });
});
