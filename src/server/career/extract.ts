import "server-only";
import { UserError } from "@/lib/action";
import { FILE_MB } from "@/lib/career";
import { checkPdf, oneByOne, plainWord } from "./unpack";

const tidy = (s: string) => s.replace(/\r\n?/g, "\n").replace(/[ \t ]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

/** The words in a PDF or Word resume. What the file is comes from its first bytes, since a name can say anything. */
export async function readResume(file: File): Promise<{ text: string; pages: number | null }> {
  if (!file.size) throw new UserError("That file is empty.");
  if (file.size > FILE_MB * 1024 * 1024) throw new UserError(`Choose a file smaller than ${FILE_MB} MB.`);
  const bytes = new Uint8Array(await file.arrayBuffer()), start = String.fromCharCode(...bytes.subarray(0, 5));
  const read: ((b: Uint8Array) => Promise<{ text: string; pages: number | null }>) | null = start === "%PDF-" ? fromPdf : start.startsWith("PK") ? fromWord : null;
  if (!read) throw new UserError("Choose a PDF or a Word file (.docx). Older .doc files need saving as .docx first.");
  const { text, pages } = await oneByOne(() => read(bytes)).catch((err) => { if (err instanceof UserError) throw err; console.warn("[resume]", err instanceof Error ? err.message : err); throw new UserError("This file couldn't be opened. Save it again as a PDF without a password, and try that."); });
  if (text.split(/\s+/).filter(Boolean).length < 40) throw new UserError("There's almost no text in this file. If it's a scan or a photo, hiring software can't read it either. Export it from Word or Google Docs as a PDF.");
  return { text: text.slice(0, 40_000), pages };
}
/** Far more than the 40,000 letters that are used. Reading stops here, however much text a page holds. */
const MOST_TEXT = 200_000;
async function fromPdf(bytes: Uint8Array) {
  await checkPdf(bytes);
  const { extractLinks, getDocumentProxy } = await import("unpdf"), pdf = await getDocumentProxy(bytes);
  if (pdf.numPages > 12) throw new UserError("This has more than 12 pages. Upload only your resume.");
  const text: string[] = []; let left = MOST_TEXT;
  for (let n = 1; n <= pdf.numPages && left > 0; n++) {
    const lines = (await pdf.getPage(n)).streamTextContent().getReader(); let page = "";
    for (let part = await lines.read(); !part.done; part = await lines.read()) {
      for (const t of part.value.items) if ("str" in t) page += t.str + (t.hasEOL ? "\n" : "");
      if (page.length > left) { await lines.cancel(new Error("enough")).catch(() => {}); break; }
    }
    text.push(page.slice(0, left)); left -= page.length;
  }
  const { links } = await extractLinks(pdf).catch(() => ({ links: [] as string[] }));
  const shown = text.join("\n"), hidden = [...new Set(links.flat())].filter((l) => /^https?:/.test(l) && !shown.includes(l)).slice(0, 10);
  return { text: tidy([shown, ...hidden].join("\n")), pages: pdf.numPages };
}
async function fromWord(bytes: Uint8Array) {
  const { default: mammoth } = await import("mammoth");
  // Asked for as HTML, because the plain text it gives runs lines together at soft breaks and loses link addresses.
  const { value } = await mammoth.convertToHtml({ buffer: plainWord(bytes) }, { convertImage: mammoth.images.imgElement(async () => ({ src: "" })) });
  const plain = value.replace(/<a [^>]*href="(https?:[^"]+)"[^>]*>(.*?)<\/a>/g, "$2 $1").replace(/<br ?\/?>|<\/(?:p|li|h\d|tr)>/g, "\n").replace(/<\/td>/g, " ").replace(/<[^>]+>/g, "");
  return { text: tidy(plain.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")), pages: null };
}
