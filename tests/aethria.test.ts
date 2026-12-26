import { expect, test } from "vitest";
import { BIOS, bioOf, SAYS } from "@/lib/aethria-fun";
import { inCrisis, isHinglish, isTender, LESSONS, noKin, onSite, tidy, tongueOf, toTeacher } from "@/lib/aethria";
import { withJi } from "@/lib/names";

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
  for (const t of ["tumhe kisne bulaya", "tum yahan kyu aayi", "kaun bola aane ko", "aapko kaise pata"]) expect(isHinglish(t), t).toBe(true);
  for (const t of ["How do I install Matlab?", "Is Suno any good?", "I live in Maine", "Who is Karna?", "who called you?"]) expect(isHinglish(t), t).toBe(false);
});
test("she answers in the language of the message, and leaves it open when the words don't show it", () => {
  expect(tongueOf("@Aethria AI tumhe kisne bulaya")).toBe("hinglish"); expect(tongueOf("@Aethria what is a left join?", "yaar ye joins samajh nahi aa rahe")).toBe("english");
  expect(tongueOf("@Aethria", "yaar ye joins samajh nahi aa rahe")).toBe("hinglish"); expect(tongueOf("@Aethria AI", "Closures are strange")).toBe("unsure"); expect(tongueOf("@Aethria samosa party")).toBe("unsure");
});
test("an emoji the AI adds is taken out, and other signs stay", () => {
  expect(tidy("Koi baat nahi, mazaa aaya. 😄", 200)).toBe("Koi baat nahi, mazaa aaya."); expect(tidy("Nice 👍🏽 work 👩‍💻!", 200)).toBe("Nice work!"); expect(tidy("5 * 3 = 15, x # y, a → b, 100%", 200)).toBe("5 * 3 = 15, x # y, a → b, 100%");
});
test("she says sorry without saying whether she is a he or a she", () => {
  expect(tidy("Kiran ji, kisi ne nahi bulaya. Maafi chahta hoon agar bura laga.", 200)).toBe("Kiran ji, kisi ne nahi bulaya. Maaf kijiye agar bura laga."); expect(tidy("Post dekhi, main maafi chahti hoon.", 200)).toBe("Post dekhi, maaf kijiye.");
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
test("a teacher is never marked, and always called with respect", () => {
  for (const [said, shown] of [
    ["Great job, Kavita! Thank you for the cheat sheet.", "Namaste Kavita ji. Thank you for the cheat sheet."], ["Thank you for the notes, Kavita Joshi.", "Thank you for the notes, Kavita ji."], ["Kavitaji, thank you for the notes. Keep it up!", "Kavita ji, thank you for the notes."],
    ["Kavita ma'am, the class is at six.", "Kavita ji, the class is at six."], ["You are absolutely right. A tuple can't change.", "Namaste Kavita ji. A tuple can't change."], ["Kavita Joshi ji, a set has no order.", "Kavita ji, a set has no order."],
    ["Bahut badhiya samjhaya aapne! Learners ke liye notes share karne ka dhanyavaad.", "Namaste Kavita ji. Learners ke liye notes share karne ka dhanyavaad."], ["Well explained. Good question!", ""],
  ] as const) expect(toTeacher(said, "Kavita Joshi"), said).toBe(shown);
  for (const t of ["Kavita ji, a good example is a library card.", "Kavita ji, the loop will keep going until n is 0.", "Kavita ji, the correct form is print(x)."]) expect(toTeacher(t, "Kavita Joshi")).toBe(t);
  expect(["Dr. Meera Shah", "Er. Vikram Sir", "V. Sharma", "Asha"].map(withJi)).toEqual(["Meera ji", "Vikram ji", "Sharma ji", "Asha ji"]); expect(toTeacher("Run it on the dev server, Dev.", "Dev Rao")).toBe("Run it on the dev server, Dev ji.");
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
