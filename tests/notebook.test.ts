import { describe, expect, it } from "vitest";
import {
  countWords,
  DEFAULT_CRITERIA,
  NOTEBOOK_TEMPLATES,
  notebookHtmlToText,
  sanitizeNotebookHtml,
} from "@/lib/notebook-templates";

describe("notebook templates and sanitizer", () => {
  it("includes the GenAI in Web Development template with all 5 topics", () => {
    const genai = NOTEBOOK_TEMPLATES.find((t) => t.id === "genai-web-dev");
    expect(genai).toBeDefined();
    expect(genai?.topics).toHaveLength(5);
    expect(genai?.criteria).toEqual(DEFAULT_CRITERIA);
  });

  it("includes the DBMS Roadmap for Web Developers template with all 10 stages", () => {
    const dbms = NOTEBOOK_TEMPLATES.find((t) => t.id === "dbms-roadmap-web-dev");
    expect(dbms).toBeDefined();
    expect(dbms?.topics).toHaveLength(10);
    expect(dbms?.criteria).toHaveLength(6);
  });

  it("includes the Essential AI Terminology (2026) template with all 13 sections", () => {
    const ai = NOTEBOOK_TEMPLATES.find((t) => t.id === "ai-terminology-web-dev-2026");
    expect(ai).toBeDefined();
    expect(ai?.topics).toHaveLength(13);
    expect(ai?.criteria).toHaveLength(6);
  });

  it("strips dangerous tags and event handlers while preserving notebook formatting", () => {
    const dirty =
      '<h2>GenAI Notes</h2><script>alert(1)</script><p onclick="evil()"><b>Bold</b> and <mark>key</mark></p><iframe src="https://evil.test"></iframe><ul><li>Item 1</li></ul>';
    const clean = sanitizeNotebookHtml(dirty);
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("<iframe");
    expect(clean).not.toContain("onclick");
    expect(clean).toContain("<h2>GenAI Notes</h2>");
    expect(clean).toContain("<b>Bold</b>");
    expect(clean).toContain("<mark>key</mark>");
    expect(clean).toContain("<li>Item 1</li>");
  });

  it("extracts readable text and counts words accurately", () => {
    const html = "<h2>Chatbots</h2><p>AI chatbots help users &amp; answer questions fast.</p><ul><li>24/7 support</li></ul>";
    const text = notebookHtmlToText(html);
    expect(text).toContain("Chatbots");
    expect(text).toContain("AI chatbots help users & answer questions fast.");
    expect(text).toContain("24/7 support");
    expect(countWords(text)).toBe(11);
  });
});
