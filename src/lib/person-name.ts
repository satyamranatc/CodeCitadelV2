/**
 * A student's name is on the register, the Google Sheet, results and certificates, so it has to be their real full name:
 * English letters only, a first and a last name, written "Asha Verma" and not "ASHA VERMA" or "asha verma".
 */
const spaces = (s: string) => s.replace(/\s+/g, " ").trim();
/** One capital first. A name like "DeSouza" that already has its own capitals is left alone. */
const capital = (w: string) => (/^[A-Z][a-z]+[A-Z][a-z]+$/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
export const properName = (name: string) => spaces(name).split(" ").map(capital).join(" ");

/** What is wrong with a student's name, in words for them, or null when it is fine. */
export function nameProblem(raw: string): string | null {
  const name = spaces(raw), words = name.split(" ");
  if (!name) return "Enter your full name.";
  if (name.includes("@")) return "Enter your name, not your email.";
  if (/\d/.test(name)) return "A name can't have numbers in it.";
  if (!/^[A-Za-z ]+$/.test(name)) return "Use English letters only. No emoji, dots or symbols.";
  if (TITLE.test(words[0]!)) return "Leave out Mr, Ms and other titles.";
  if (words.length < 2) return "Enter your last name too.";
  if (words.length > 5 || name.length > 60 || words.some((w) => w.length > 25)) return "That's too long for a name.";
  if (words[0]!.length < 2 || words.at(-1)!.length < 2) return "Write your first and last name in full, not just a letter.";
  if (/(.)\1\1/i.test(name) || words.every((w) => !/[aeiouy]/i.test(w)) || new Set(words.map((w) => w.toLowerCase())).size === 1 || words.some((w) => FAKE.has(w.toLowerCase()))) return "Enter your real name, as it should be on your certificate.";
  return null;
}
const FAKE = new Set(["test", "testing", "demo", "student", "user", "admin", "teacher", "unknown", "anonymous", "name", "gmail", "com", "abc", "xyz", "asdf", "qwerty", "member"]);
const TITLE = /^(mr|mrs|ms|miss|dr|prof|sir)$/i;
/** Letters that stay one piece when accents are taken off. */
const PLAIN: Record<string, string> = { ø: "o", Ø: "O", ð: "d", Ð: "D", đ: "d", Đ: "D", ł: "l", Ł: "L", ı: "i", æ: "ae", Æ: "Ae", œ: "oe", Œ: "Oe", ß: "ss" };

/** The best that can be made of a name nobody checked, such as the one that comes from Google: no email, emoji, numbers or capitals. */
export function tidyName(raw: string): string {
  const letters = spaces(raw.normalize("NFKC").replace(/@\S*/g, " ").normalize("NFD").replace(/\p{M}/gu, "").replace(/['’]/g, "").replace(/[øØðÐđĐłŁıæÆœŒß]/g, (c) => PLAIN[c]!).replace(/[^A-Za-z]+/g, " "));
  return properName(spaces(letters).split(" ").filter((w) => !TITLE.test(w)).join(" ")).slice(0, 60).trim() || "New Student";
}
