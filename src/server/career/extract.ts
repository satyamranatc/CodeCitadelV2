import "server-only";
import { UserError } from "@/lib/action";
import { FILE_MB, unzippedSize } from "@/lib/career";

const tidy = (s: string) => s.replace(/\r\n?/g, "\n").replace(/[ \t ]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

/** The words in a PDF or Word resume. What the file is comes from its first bytes, since a name can say anything. */
export async function readResume(file: File): Promise<{ text: string; pages: number | null }> {
  if (!file.size) throw new UserError("That file is empty.");
  if (file.size > FILE_MB * 1024 * 1024) throw new UserError(`Choose a file smaller than ${FILE_MB} MB.`);
  const bytes = new Uint8Array(await file.arrayBuffer()), start = String.fromCharCode(...bytes.subarray(0, 5));
  const read = start === "%PDF-" ? fromPdf(bytes) : start.startsWith("PK") ? fromWord(bytes) : null;
  if (!read) throw new UserError("Choose a PDF or a Word file (.docx). Older .doc files need saving as .docx first.");
  const { text, pages } = await read.catch((err) => { if (err instanceof UserError) throw err; console.warn("[resume]", err instanceof Error ? err.message : err); throw new UserError("This file couldn't be opened. Save it again as a PDF without a password, and try that."); });
  if (text.split(/\s+/).filter(Boolean).length < 40) throw new UserError("There's almost no text in this file. If it's a scan or a photo, hiring software can't read it either. Export it from Word or Google Docs as a PDF.");
  return { text: text.slice(0, 40_000), pages };
}
async function fromPdf(bytes: Uint8Array) {
  const { extractLinks, extractText, getDocumentProxy } = await import("unpdf"), pdf = await getDocumentProxy(bytes);
  if (pdf.numPages > 12) throw new UserError("This has more than 12 pages. Upload only your resume.");
  const { text, totalPages } = await extractText(pdf, { mergePages: false }), { links } = await extractLinks(pdf).catch(() => ({ links: [] as string[] }));
  const shown = text.join("\n"), hidden = [...new Set(links.flat())].filter((l) => /^https?:/.test(l) && !shown.includes(l)).slice(0, 10);
  return { text: tidy([shown, ...hidden].join("\n")), pages: totalPages };
}
async function fromWord(bytes: Uint8Array) {
  if ((unzippedSize(bytes) ?? Infinity) > 60 * 1024 * 1024) throw new UserError("This Word file is too large once opened. Save it again without pictures.");
  const { default: mammoth } = await import("mammoth");
  // Asked for as HTML, because the plain text it gives runs lines together at soft breaks and loses link addresses.
  const { value } = await mammoth.convertToHtml({ buffer: Buffer.from(bytes) }, { convertImage: mammoth.images.imgElement(async () => ({ src: "" })) });
  const plain = value.replace(/<a [^>]*href="(https?:[^"]+)"[^>]*>(.*?)<\/a>/g, "$2 $1").replace(/<br ?\/?>|<\/(?:p|li|h\d|tr)>/g, "\n").replace(/<\/td>/g, " ").replace(/<[^>]+>/g, "");
  return { text: tidy(plain.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")), pages: null };
}
