import { expect, test } from "vitest";
import { BIOS, bioOf, SAYS } from "@/lib/aethria-fun";
import { inCrisis, isHinglish, isTender, LESSONS, noKin, onSite, tidy } from "@/lib/aethria";

test("words that mean someone may hurt themselves are noticed, and everyday ones aren't", () => {
  for (const t of ["I want to die", "i dont want to live anymore", "I don’t want to live", "thinking about suicide", "mar jana chahta hoon", "mai mar jaunga", "jeena nahi chahti", "khudkushi kar lunga", "मरना चाहता हूँ"]) expect(inCrisis(t), t).toBe(true);
  for (const t of ["the process was killed", "my laptop died", "kill the server with ctrl c", "I ended my loop", "margin and padding", "marks kitne aaye", "self join in SQL"]) expect(inCrisis(t), t).toBe(false);
});
test("nobody is teased about something that hurts", () => {
  for (const t of ["I failed again", "feeling alone today", "aaj bahut udaas hoon", "papa is in hospital", "I want to die"]) expect(isTender(t), t).toBe(true);
  expect(isTender("gm everyone")).toBe(false);
});
test("Hinglish is told apart from English", () => {
  expect(isHinglish("yaar ye loop samajh nahi aa raha hai")).toBe(true); expect(isHinglish("यह क्या है")).toBe(true);
  expect(isHinglish("How do I join two tables?")).toBe(false); expect(isHinglish("My friend Kal wrote this")).toBe(false);
});
test("links, marks and labels the AI adds are taken out, and long answers end at a sentence", () => {
  expect(tidy("Aethria: **Hi** there, see [this](https://bad.example) or https://bad.example/x now", 200)).toBe("Hi there, see this or now");
  expect(tidy(`${"One two three. ".repeat(20)}`, 100)).toMatch(/three\.$/);
  expect(tidy("a ".repeat(200), 50).length).toBeLessThanOrEqual(51);
});
test("nobody is called bhai, bro or didi, and other people's brothers stay", () => {
  for (const [said, shown] of [
    ["Bhai, kaam shuru karo! Keep it up!", "Kaam shuru karo! Keep it up!"], ["Mast poster hai, bhai!", "Mast poster hai!"], ["Mast poster hai bhai!", "Mast poster hai!"], ["Arre bhai, ye accha hai.", "Arre, ye accha hai."],
    ["Nice. bro, try a loop next", "Nice. Try a loop next"], ["Hey dude, what is left?", "Hey, what is left?"], ["Wah didi! Kya poster hai.", "Wah! Kya poster hai."], ["Haan bhaiya, chalega", "Haan, chalega"], ["Beta, dhyan se padho.", "Dhyan se padho."],
  ] as const) { expect(tidy(said, 200)).toBe(shown); }
  for (const t of ["Apne bhai ko bhi dikhao.", "Bhai ko bolo ki wo try kare.", "Ek hi bhai hai uska.", "Try alpha, beta, and gamma.", "The library is in beta.", "Brother printers use this driver.", "Your didi can help you with it.", "Yaar, ye loop dekho!"]) expect(noKin(t), t).toBe(t);
});
test("a link is only taken from the site it should be on", () => {
  expect(onSite("https://www.web.dev/a?utm=1", "web.dev")).toBe("https://www.web.dev/a"); expect(onSite("https://evil.example/web.dev", "web.dev")).toBe(""); expect(onSite("javascript:alert(1)", "web.dev")).toBe("");
  expect(onSite("http://web.dev/x", "web.dev")).toBe(""); expect(onSite("https://notweb.dev/x", "web.dev")).toBe("");
});
test("every lesson has its own link", () => { expect(new Set(LESSONS.map((l) => l.url)).size).toBe(LESSONS.length); for (const l of LESSONS) expect(l.url).toMatch(/^https:\/\//); });
test("the bio changes every day, always says it is an AI, and fits", () => {
  expect(bioOf("2026-12-23")).toBe(bioOf("2026-12-23")); expect(bioOf("2026-12-23")).not.toBe(bioOf("2026-12-24"));
  expect(new Set(BIOS).size).toBe(BIOS.length); expect(new Set(SAYS).size).toBe(SAYS.length);
  const days = BIOS.map((_, i) => bioOf(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)));
  // Every line gets its day before any comes back.
  expect(new Set(days.map((b) => b.split(" (")[0])).size).toBe(BIOS.length);
  for (const bio of days) { expect(bio).toMatch(/I'm an AI/); expect(bio.length).toBeLessThanOrEqual(200); }
});
