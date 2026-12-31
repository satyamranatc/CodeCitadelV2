import { expect, test } from "vitest";
import { called, callCounter, CALLS_MS, nameBook, nameListener, sounds, type Heard } from "@/lib/name-call";

const people = (...names: string[]) => nameBook(names.map((name) => ({ id: name, name })));
const all = people("Neeta Sharma", "Rahul Verma", "Diya Patel", "Ram Gupta", "Karan Shah", "Aditya Rao", "Siddharth Jain", "Saurabh Soni", "Mohd Faizan", "Lakshmi Iyer");
const who = (text: string, o?: Parameters<typeof called>[2], book = all) => Object.fromEntries(called(text, book, o));

test("a name sounds the same in Hindi and in English, however it is spelled", () => {
  for (const same of [["Neeta", "Nita", "NEETA", "Neetha", "नीता"], ["Rahul", "राहुल"], ["Aditya", "Aaditya", "आदित्य"], ["Siddharth", "Sidharth", "सिद्धार्थ"], ["Saurabh", "Sourabh", "सौरभ"], ["Laxmi", "Lakshmi", "लक्ष्मी"], ["Vijay", "विजय"], ["Faizan", "Faizaan", "फैज़ान", "फैजान"],
    ["Priya", "प्रिया"], ["Gaurav", "Gourav", "गौरव"], ["Sonia", "Soniya", "सोनिया"], ["Krishna", "कृष्णा", "कृष्ण"], ["Pooja", "Puja", "पूजा"], ["Zoya", "ज़ोया", "जोया"], ["Jayesh", "जयेश"], ["Khushboo", "Khushbu", "खुशबू"], ["Pragya", "प्रज्ञा"], ["Vaishnavi", "वैष्णवी"], ["Sambhav", "संभव"], ["Abhishek", "Abishek", "अभिषेक"], ["Harsh", "हर्ष"], ["Deepanshu", "दीपांशु"], ["Akshay", "अक्षय"]])
    for (const other of same) expect(sounds(other).some((k) => sounds(same[0]!).includes(k)), `${same[0]} and ${other}`).toBe(true);
});
test("names that only look alike stay apart", () => {
  for (const [a, b] of [["Neeta", "नीट"], ["Neeta", "neat"], ["Meera", "मेरा"], ["Nikhil", "निकल"], ["Karan", "Kiran"], ["Priya", "Riya"], ["Yash", "yes"], ["Rohan", "Roshan"], ["Sonu", "सुनो"], ["Sana", "सुना"], ["Shyam", "शाम"], ["Isha", "Asha"]] as const) expect(sounds(a).some((k) => sounds(b).includes(k)), `${a} and ${b}`).toBe(false);
});
test("the ways a teacher calls somebody", () => {
  for (const text of ["Hey Neeta samajh aaya", "नीता आवाज आ रही है", "hello Neeta", "हेलो नीता", "अच्छा तो बताओ नीता इसका आउटपुट क्या होगा", "Neeta, are you there?"]) expect(who(text), text).toEqual({ "Neeta Sharma": 1 });
  expect(who("Hey Rahul did you got this")).toEqual({ "Rahul Verma": 1 }); expect(who("राहुल राहुल सुनो")).toEqual({ "Rahul Verma": 2 }); expect(who("Neeta and Rahul")).toEqual({ "Neeta Sharma": 1, "Rahul Verma": 1 });
  // Nobody is called Mohd.
  expect(who("हेलो फैजान")).toEqual({ "Mohd Faizan": 1 }); expect(who("mohd bolo")).toEqual({});
});
test("ordinary words are nobody's name until the teacher clearly means a person", () => {
  for (const text of ["value return कर दिया", "इस कारण से error आया", "RAM kya hai", "store it in the ram and run", "यह भी करना है", "neat code and clean code", "the NEET exam", "मेरा code"]) expect(who(text), text).toEqual({});
  for (const text of ["hey Diya", "दिया बोलो", "Diya can you see", "दिया बेटा", "Diya Patel"]) expect(who(text), text).toEqual({ "Diya Patel": 1 });
  expect(who("हेलो राम")).toEqual({ "Ram Gupta": 1 }); expect(who("करण", { ended: true })).toEqual({ "Karan Shah": 1 }); expect(who("करण")).toEqual({}); expect(who("दिया", { before: "hello" })).toEqual({ "Diya Patel": 1 });
});
test("two students with one first name are both called, unless the surname says which", () => {
  const two = people("Rahul Verma", "Rahul Gupta", "Neha"); expect(who("rahul bolo", {}, two)).toEqual({ "Rahul Verma": 1, "Rahul Gupta": 1 }); expect(who("राहुल गुप्ता बोलो", {}, two)).toEqual({ "Rahul Gupta": 1 });
});
test("a name that was heard a little wrong counts only when somebody is being called", () => {
  expect(who("hello siddhart")).toEqual({ "Siddharth Jain": 1 }); expect(who("hey sidhant")).toEqual({}); expect(who("hey saurav")).toEqual({}); expect(who("lakshmo ka code")).toEqual({}); expect(who("hey lakshmo")).toEqual({ "Lakshmi Iyer": 1 });
  expect(who("neeta", { sure: false })).toEqual({}); expect(who("hello neeta", { sure: false })).toEqual({ "Neeta Sharma": 1 }); expect(who("हेलो सिद्ध अर्थ")).toEqual({ "Siddharth Jain": 1 });
});
test("a greeting that was written together with the name", () => {
  for (const text of ["हेनिता डिड यू गेट थीस", "heyneeta did you get this", "हेलोनीता"]) expect(who(text), text).toEqual({ "Neeta Sharma": 1 });
  expect(who("हेमंत बोलो", {}, people("Hemant Rao", "Mant Singh"))).toEqual({ "Hemant Rao": 1 }); expect(who("हेडर file")).toEqual({});
});
test("names nobody can be called by are left alone", () => { expect(nameBook([{ id: "1", name: "" }, { id: "2", name: "A" }, { id: "3", name: "🙂" }])).toEqual([]); expect(who("hey a", {}, people("A. Rahul"))).toEqual({}); expect(who("hey rahul", {}, people("A. Rahul"))).toEqual({ "A. Rahul": 1 }); });

const now = (...said: string[]): Heard => ({ final: false, said }), end = (...said: string[]): Heard => ({ final: true, said });
test("each call counts once while the browser writes the same words again and again", () => {
  const l = nameListener(), hear = (...h: Heard[]) => l.hear(h, all);
  expect(hear(now("hey"))).toEqual([]); expect(hear(now("hey neeta"))).toEqual([]); expect(l.hear([now("hey neeta")], all, true)).toEqual(["Neeta Sharma"]);
  expect(hear(now("hey neeta samajh"))).toEqual([]); expect(hear(now("hey neeta"), now(" samajh aaya"))).toEqual([]); expect(hear(end("hey neeta samajh aaya"))).toEqual([]);
  expect(hear(end("hey neeta samajh aaya"), now("neeta sun"))).toEqual(["Neeta Sharma"]); expect(hear(end("hey neeta samajh aaya"), end("neeta suno neeta"))).toEqual(["Neeta Sharma"]);
});
test("a word that moves to an earlier line isn't a second call", () => {
  const l = nameListener(); expect(l.hear([now("hey"), now(" neeta samajh")], all)).toEqual(["Neeta Sharma"]); expect(l.hear([end("hey neeta"), now(" samajh aaya")], all)).toEqual([]); expect(l.hear([end("hey neeta"), end("samajh aaya neeta")], all)).toEqual(["Neeta Sharma"]);
});
test("the name that goes on to become another one is never called", () => {
  const book = people("Ramesh Rao", "Ram Gupta"), l = nameListener(); expect(l.hear([now("hey ram")], book)).toEqual([]); expect(l.hear([now("hey ramesh")], book)).toEqual([]); expect(l.hear([end("hey ramesh")], book)).toEqual(["Ramesh Rao"]);
});
test("the browser's other guesses help, and a new list starts from nothing", () => {
  const l = nameListener(); expect(l.hear([end("hello mita", "hello neeta")], all)).toEqual(["Neeta Sharma"]); l.restart(); expect(l.hear([end("hello neeta")], all)).toEqual(["Neeta Sharma"]);
  l.restart(); expect(l.hear([end("hello")], all)).toEqual([]); expect(l.hear([end("hello"), end("diya")], all)).toEqual(["Diya Patel"]);
});
test("a call that was heard and then taken back doesn't swallow the next one", () => {
  const l = nameListener(); expect(l.hear([now("neeta ko")], all)).toEqual(["Neeta Sharma"]); expect(l.hear([end("mita ko")], all)).toEqual([]); expect(l.hear([end("mita ko"), now("neeta bolo na")], all)).toEqual(["Neeta Sharma"]);
});
test("calls add up for a minute, until the student answers", () => {
  const c = callCounter(); expect([c.add("n", 0), c.add("n", 5000), c.add("n", 9000), c.add("r", 9000)]).toEqual([1, 2, 3, 1]);
  expect(c.answered("n", 10_000)).toBe(true); expect(c.answered("n", 10_000)).toBe(false); expect(c.add("n", 11_000)).toBe(1); expect(c.add("n", 11_000 + CALLS_MS)).toBe(1);
});
