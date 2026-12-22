import { describe, expect, it } from "vitest";
import {
  countWords,
  DEFAULT_CRITERIA,
  NOTEBOOK_TEMPLATES,
  notebookHtmlToText,
  NOTEBOOK_SHELVES,
  sanitizeNotebookHtml,
  topicParts,
  topicProgress,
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

  it("leaves nothing a browser could run, however the tag is written", () => {
    for (const bad of ['<svg/onload=alert(1)>', '<img/src=x/onerror=alert(1)>', '<p title="><img src=x onerror=alert(1)>">hi</p>', '<img src=x onerror=alert(1) ', '<scr<script></script>ipt>alert(1)</script>', '<<p>img src=x onerror=alert(1)>', '<p/onclick=alert(1)>x</p>']) {
      expect(sanitizeNotebookHtml(bad).match(/<[^>]*>?/g)?.filter((t) => !/^<\/?(p|br \/|hr \/)>$/.test(t)) ?? []).toEqual([]);
    }
    expect(sanitizeNotebookHtml("<p>if a &lt; b</p>")).toBe("<p>if a &lt; b</p>");
  });

  it("takes a list out of the paragraph the browser put it in", () => {
    expect(sanitizeNotebookHtml("<p>One</p><p><ul><li>a</li></ul></p><p></p>")).toBe("<p>One</p><ul><li>a</li></ul>");
  });

  it("keeps every template short, clear and on a shelf", () => {
    expect(new Set(NOTEBOOK_TEMPLATES.map((t) => t.id)).size).toBe(NOTEBOOK_TEMPLATES.length);
    for (const shelf of Object.keys(NOTEBOOK_SHELVES)) expect(NOTEBOOK_TEMPLATES.some((t) => t.shelf === shelf)).toBe(true);
    for (const t of NOTEBOOK_TEMPLATES) for (const topic of t.topics) {
      expect(topic.length).toBeLessThan(110);
      expect(topicParts(topic).hint, topic).not.toBe("");
    }
  });

  it("knows which topics are written, by the words under their heading", () => {
    const html = `<h2>Joins</h2><p>${"word ".repeat(30)}</p><h2>Indexes</h2><p>short one</p>`;
    expect(topicProgress(html, ["Joins: inner and left", "2. Indexes — B-tree basics", "Views"]).map((t) => [t.name, t.words, t.done])).toEqual([["Joins", 30, true], ["Indexes", 2, false], ["Views", 0, false]]);
  });
});
