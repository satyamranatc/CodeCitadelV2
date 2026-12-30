import { describe, expect, test } from "vitest";
import { cutCaption, extractFirstLink, hasFormattingSyntax, plainWords, safeHttpUrl, tokenizeInline } from "@/lib/post-format";

describe("Community rich caption formatting", () => {
  test("parses **bold**, *bold*, ==highlight==, `code`, #tags, and links cleanly", () => {
    const tokens = tokenizeInline("Created this. *Still a work in progress*, **polished**, ==important update==, `npm run dev` #React [Live Demo](https://codecitadel.in/demo)");
    expect(tokens).toEqual([
      { type: "text", value: "Created this. " },
      { type: "bold", value: "Still a work in progress" },
      { type: "text", value: ", " },
      { type: "bold", value: "polished" },
      { type: "text", value: ", " },
      { type: "highlight", value: "important update" },
      { type: "text", value: ", " },
      { type: "code", value: "npm run dev" },
      { type: "text", value: " " },
      { type: "tag", value: "#React" },
      { type: "text", value: " " },
      { type: "link", url: "https://codecitadel.in/demo", label: "Live Demo", tail: "" },
    ]);
    expect(hasFormattingSyntax("plain words only")).toBe(false);
    expect(hasFormattingSyntax("hello ==world==")).toBe(true);
  });

  test("does not turn arithmetic asterisks or unsafe javascript: URLs into formatting or links", () => {
    const math = tokenizeInline("2 * 3 = 6 and 4 * 5 = 20");
    expect(math).toEqual([{ type: "text", value: "2 * 3 = 6 and 4 * 5 = 20" }]);

    const unsafe = tokenizeInline("[click](javascript:alert(1))");
    expect(unsafe.every((t) => t.type === "text")).toBe(true);
    expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpUrl("example.com/demo")).toBe("https://example.com/demo");
  });

  test("extracts first non-YouTube link with optional label", () => {
    expect(extractFirstLink("Check out [My Portfolio](https://satyam.dev) today!")).toEqual({
      url: "https://satyam.dev/",
      label: "My Portfolio",
    });
    expect(extractFirstLink("Watch https://youtu.be/dQw4w9WgXcQ and read https://react.dev/learn")).toEqual({
      url: "https://react.dev/learn",
    });
    expect(extractFirstLink("Only video https://youtu.be/dQw4w9WgXcQ")).toBeNull();
  });

  test("parses CodeCitadel custom logo shortcodes while leaving unknown colons and timestamps untouched", () => {
    const tokens = tokenizeInline("Built with :py: and :react: :aethria_star: at 10:30:00 :not_a_logo:");
    expect(tokens).toEqual([
      { type: "text", value: "Built with " },
      { type: "emoji", code: "py" },
      { type: "text", value: " and " },
      { type: "emoji", code: "react" },
      { type: "text", value: " " },
      { type: "emoji", code: "aethria_star" },
      { type: "text", value: " at 10:30:00 " },
      { type: "text", value: ":not_a_logo:" },
    ]);
    expect(hasFormattingSyntax("Shipped :citadel:")).toBe(true);
  });
});

describe("Links and long captions", () => {
  const label = (text: string) => tokenizeInline(text).flatMap((t) => (t.type === "link" ? [t.label] : []))[0];
  test("a link can't pretend to lead somewhere else", () => {
    expect(label("[google.com](https://evil.example/login)")).toBe("evil.example/login");
    expect(label("[https://www.codecitadel.in/exams](https://evil.example)")).toBe("evil.example/");
    expect(label("[codecitadel.in](https://www.codecitadel.in/demo)")).toBe("codecitadel.in");
    expect(label("[github.com/me](https://gist.github.com/me)")).toBe("github.com/me");
    expect(label("[My site](https://evil.example)")).toBe("My site");
    expect(label("[Node.js notes](https://nodejs.org)")).toBe("Node.js notes");
  });
  test("the words alone have no signs in them", () => {
    expect(plainWords("**Hi** ==all== :py: see [my app](https://a.example), `npm i`")).toBe("Hi all see my app, npm i");
    expect(plainWords("2 * 3 = 6")).toBe("2 * 3 = 6");
  });
  test("a long caption never ends inside a link, something bold or a word", () => {
    expect(cutCaption("short", 480)).toBe("short");
    expect(cutCaption(`${"word ".repeat(20)}`, 52)).toBe(`${"word ".repeat(10).trim()}…`);
    expect(cutCaption(`Look at [my portfolio](https://a.example/a/long/one) now`, 20)).toBe("Look at…");
    expect(cutCaption(`Read **all of this part** first`, 12)).toBe("Read…");
    expect(cutCaption("a".repeat(600), 480)).toBe(`${"a".repeat(480)}…`);
  });
});
