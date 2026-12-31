import { firstName } from "./names";
import { SITE_URL } from "./site";

/** The community's AI member. Its name says what it is, because people tell it things they would think twice about telling a machine. */
export const AETHRIA = {
  email: "aethria@codecitadel.in", name: "Aethria AI", photo: `${SITE_URL}/aethria.jpg`,
  bio: "An AI friend from CodeCitadel. I share one thing from scratch and one good read a day. Message me about a doubt, a plan or a bad day. For dates and marks, ask your teacher.",
} as const;

/** One idea at a time, from the start. The links are to the people who make the thing, or to teachers we trust. */
export const LESSONS: { topic: string; tags: string[]; url: string; from: string }[] = [
  { topic: "What a variable is, and why a good name for it matters", tags: ["python", "selflearning"], url: "https://docs.python.org/3/tutorial/introduction.html", from: "the Python tutorial" },
  { topic: "What HTML is, and why a page has tags", tags: ["html", "webdev"], url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content", from: "MDN" },
  { topic: "What a database table is, and what SELECT does", tags: ["sql"], url: "https://www.postgresql.org/docs/current/tutorial-select.html", from: "the PostgreSQL docs" },
  { topic: "What AI, machine learning and deep learning mean, and how they differ", tags: ["ai"], url: "https://developers.google.com/machine-learning/intro-to-ml", from: "Google for Developers" },
  { topic: "What Git is, and why developers save their work in commits", tags: ["git"], url: "https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F", from: "the Git book" },
  { topic: "How to remember what you study: testing yourself and spacing it out", tags: ["selflearning", "life"], url: "https://www.learningscientists.org/blog/2016/6/23-1", from: "The Learning Scientists" },
  { topic: "If and else: how a program makes a choice", tags: ["python"], url: "https://docs.python.org/3/tutorial/controlflow.html", from: "the Python tutorial" },
  { topic: "The box model: content, padding, border and margin in CSS", tags: ["css", "webdev"], url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Box_model", from: "MDN" },
  { topic: "GROUP BY: putting rows in piles and counting each pile", tags: ["sql"], url: "https://www.postgresql.org/docs/current/tutorial-agg.html", from: "the PostgreSQL docs" },
  { topic: "Training data and test data: why a model is checked on things it hasn't seen", tags: ["ai", "research"], url: "https://developers.google.com/machine-learning/crash-course/overfitting/dividing-datasets", from: "Google's ML crash course" },
  { topic: "What a server is, and what happens when you open a website", tags: ["webdev"], url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works", from: "MDN" },
  { topic: "How to write a resume that a stranger understands in ten seconds", tags: ["life"], url: "https://www.codecitadel.in/career", from: "CodeCitadel Career" },
  { topic: "Loops: how to make a computer repeat a job", tags: ["python", "dsa"], url: "https://docs.python.org/3/tutorial/controlflow.html#for-statements", from: "the Python tutorial" },
  { topic: "Flexbox: putting boxes side by side without a fight", tags: ["css", "webdev"], url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Flexbox", from: "MDN" },
  { topic: "Joins: bringing two tables together with an id", tags: ["sql"], url: "https://www.postgresql.org/docs/current/tutorial-join.html", from: "the PostgreSQL docs" },
  { topic: "What a neural network does, layer by layer", tags: ["ai"], url: "https://www.3blue1brown.com/lessons/neural-networks", from: "3Blue1Brown" },
  { topic: "What a container is, and the problem Docker solves", tags: ["devops"], url: "https://docs.docker.com/get-started/docker-overview/", from: "the Docker docs" },
  { topic: "Functions: writing something once and using it many times", tags: ["python"], url: "https://docs.python.org/3/tutorial/controlflow.html#defining-functions", from: "the Python tutorial" },
  { topic: "Events in JavaScript: how a page knows that you clicked", tags: ["javascript", "webdev"], url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Events", from: "MDN" },
  { topic: "Cleaning data in pandas: what to do with empty cells", tags: ["python"], url: "https://pandas.pydata.org/docs/user_guide/missing_data.html", from: "the pandas docs" },
  { topic: "Tokens: how a chatbot cuts up what you write", tags: ["ai"], url: "https://huggingface.co/learn/llm-course/chapter2/4", from: "the Hugging Face course" },
  { topic: "Lists and dictionaries, and when to use which", tags: ["python", "dsa"], url: "https://docs.python.org/3/tutorial/datastructures.html", from: "the Python tutorial" },
  { topic: "Components in React: building a page from small pieces", tags: ["react", "webdev"], url: "https://react.dev/learn/your-first-component", from: "the React docs" },
  { topic: "Reading an error message calmly: the last line first", tags: ["python", "selflearning"], url: "https://docs.python.org/3/tutorial/errors.html", from: "the Python tutorial" },
  { topic: "Classes and objects in Java, with a cookie cutter", tags: ["java"], url: "https://dev.java/learn/oop/", from: "dev.java" },
  { topic: "What an API is, and how two programs talk", tags: ["webdev"], url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Client-side_APIs/Introduction", from: "MDN" },
  { topic: "Passwords: why a site should never know yours", tags: ["webdev"], url: "https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html", from: "OWASP" },
  { topic: "Choosing the right chart for a question", tags: ["powerbi"], url: "https://www.data-to-viz.com/", from: "From Data to Viz" },
];

export const plainText = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#0?39;|&apos;|&#8217;|&rsquo;/g, "'").replace(/&amp;/g, "&").replace(/<[^>]*>/g, " ").replace(/&#?\w+;/g, " ").replace(/\s+/g, " ").trim();
/** The address without its tracking, and only when it is on the site it should be on. */
export function onSite(link: string, site: string) {
  try { const u = new URL(link.trim().replace(/&amp;/g, "&")); return u.protocol === "https:" && (u.hostname === site || u.hostname.endsWith(`.${site}`)) ? `${u.origin}${u.pathname}` : ""; } catch { return ""; }
}

/** Words that mean someone may be thinking of hurting themselves, in English, Hinglish and Hindi. Being asked once too often is better than being missed. */
const CRISIS = /\b(suicid\w*|kill(ing)? my ?self|end(ing)? my life|end it all|self ?harm\w*|hurt(ing)? my ?self|cut(ting)? my ?self|(want|going|better) to die|wanna die|better off dead|don'?t want to (live|be alive)|no reason to live|khud ?kh?ushi|aa?tm ?a?hatya|mar ?jaa?na? (chah?t\w+|hai|hoon)|mar ?jaa?(u|un|unga|ungi|oon)\b|marna chah?t\w+|jee?na nah?i+n?( chah?t\w+)?|jaan de (d\w+)|khud ?ko (maar|khatam|nuksaa?n)\w*)\b|आत्महत्या|खुदकुशी|ख़ुदकुशी|मरना चाहत|मर जाना चाहत|जीना नहीं चाहत|जान दे द/iu;
export const inCrisis = (text: string) => CRISIS.test(text.replace(/[’‘]/g, "'"));
/** Tele-MANAS is the Government of India's free line for mental health, open day and night. */
export const CARE = "Please don't stay alone with this. Call Tele-MANAS on 14416. It's free, open day and night, and they speak Hindi and English. If you are in danger right now, call 112. And tell one person you trust today: someone at home, a friend or your teacher.";
/** Posts that are never teased about, whatever they say. */
const TENDER = /\b(sad|alone|lonely|depress\w*|anxi\w*|stress\w*|cry\w*|fail\w*|died|death|passed away|hospital|sick|ill|accident|breakup|family|papa|mummy|mom|dad|money|fees|scared|afraid|worried|hate my ?self|tired|give up|quit|udaa?s|akel\w+|dukh\w*|pareshaa?n|tension|bimaa?r|rona|ro raha|ro rahi|haar gay\w+)\b|उदास|अकेल|दुख|परेशान|बीमार/iu;
export const isTender = (text: string) => TENDER.test(text) || inCrisis(text);

/** Words that are Hindi in Roman letters nearly every time. One alone can still be somebody's name, so it takes two different ones. */
const HINGLISH = /\b(hai|hain|hoon|hu|nahi|nahin|nhi|kya|kaise|kyu|kyun|mera|meri|mere|mujhe|maine|yaar|bhai|aur|raha|rahi|rahe|karna|kar|karo|ho gaya|thoda|bahut|bohot|acha|accha|matlab|samajh|aaj|kal|wala|wali|toh|bhi|tum|aap|hum|kaun|kon|kab|kahan|kuch|sab|abhi|phir|arre|arey|wah|yeh|ye|woh|ko|ka|ki|ke|se|mein|bola|bolo|aane|aaya|aayi|jao|sahi|theek|thik|tha|thi|gaya|gayi|lekin)\b/giu;
/** These are never anything else. In a short message one of them is enough: "tumhe kisne bulaya" is no English. Matlab, Suno, Maine and Karna are, so they aren't here. */
const SURELY = /\b(tumhe|tumhen|tumko|tumne|tumhar[aie]|tujhe|aapko|aapne|aapk[aie]|mujhe|mujhko|humne|humko|hamar[aie]|kisne|kisko|kiske|kiska|kyu|kyun|kyon|kyunki|kaise|kaisa|kaisi|yahan|yaha|wahan|nahi|nahin|nhi|bulaya|bulao|batao|bataiye|batana|chahiye|samajh|karo|kijiye|dijiye|dekho|chalo)\b/iu, SHORT = 8;
/** Hindi in Roman letters, or anything in Devanagari. */
export const isHinglish = (text: string) => /[ऀ-ॿ]{2}/u.test(text) || new Set((text.match(HINGLISH) ?? []).map((w) => w.toLowerCase())).size >= 2 || (SURELY.test(text) && text.trim().split(/\s+/).length <= SHORT);
const PLAINLY = /\b(what|how|why|who|when|where|which|can|could|does|did|you|your|my|this|that|please|explain|and|with|have|should|would|will|about|thanks?|it|for|of)\b/iu;
/** The language to answer in. No list knows every word, so "unsure" leaves it to the AI. A message of nothing but names goes by the words around it. */
export function tongueOf(text: string, around = ""): "hinglish" | "english" | "unsure" {
  const own = text.replace(/@[\p{L}\p{N}_]+(?: AI\b)?/gu, " ").trim();
  return isHinglish(own) ? "hinglish" : PLAINLY.test(own) ? "english" : !/\p{L}{2}/u.test(own) && isHinglish(around) ? "hinglish" : "unsure";
}

/** Told to every AI that talks to one person. A name or a photo doesn't say who someone is, and calling a girl "bhai" hurts more than any answer helps. */
export const ADDRESS = `You don't know if the person you talk to is a girl or a boy, a man or a woman. Never guess it from a name, and never use a word that says it: no bhai, bhaiya, bro, dude, man, didi, sis, behen, beta, ladke, sir or madam, and no "he" or "she" for them. In Hinglish use "aap", and sentences that are the same for everyone: "aapne accha banaya", "ye try karo", "samajh aaya?", not "tum kar rahe ho" or "tum kar rahi ho". You are neither yourself, so in Hinglish say "mujhe accha laga" and "maine dekha", not "main kar raha hoon", "main kar rahi hoon", "main aaya" or "main aayi".`;

const KIN = "(?:bhai(?:ya|yya|jaan|log)?|bhiya|bro|bruh|dude|didi|sis|beh[ae]?n(?:a|ji)?)", ANYONE = `(?:${KIN}|bet[ai])`;
const OPENER = "arre|arey|haan|hey|hi|hello|hola|oye|w+a+h|suno|dekho|chalo|thanks|shaa?baa?sh|sahi|mast|nice|namaste";
const START = new RegExp(`(^|[.!?…।\\n]\\s*)${ANYONE}\\s*[,!]+\\s*(\\S?)`, "giu");
const AFTER = new RegExp(`\\b(${OPENER})\\s+${ANYONE}\\b(?!\\s+(?:ko|ke|ki|ka|se|ne|hai|hain|ho|bhi|and|aur)\\b)`, "giu");
const END = new RegExp(`(?:\\s*,\\s*|(?<=\\b(?:hai|hain|ho|karo|lo|do|gaya|gayi)\\s*)\\s)${KIN}(?=\\s*(?:[,.!?…।]|$))`, "gimu");
/** Takes out "bhai", "bro" or "didi" where someone is called that. "Tumhare bhai ne" and "my bro said" are about somebody else and stay. */
export const noKin = (text: string) => text.replace(AFTER, "$1").replace(END, "").replace(START, (_, before: string, next: string) => before + next.toUpperCase());

/** What somebody says who marks the work of somebody else. Kind words to a learner, and not Aethria's place to say to a teacher. */
const VERDICT = /\b(?:(?:great|good|nice|excellent|amazing|awesome|wonderful|brilliant|fantastic|superb|solid|lovely) (?:job|work|post|point|effort|try|attempt|explanation|question|thinking|progress|going)|well (?:done|explained|written|said|put|made|taught)|(?:nicely|clearly|beautifully|perfectly) (?:done|explained|written|put|said|made|taught)|keep (?:it up|up the)|way to go|proud of you|you(?:['’]re| are) (?:absolutely |totally |quite |completely )?(?:right|correct)|you got (?:it|this)|spot on|full marks|impress(?:ive|ed)|shaa?baa?sh|sahi (?:kaha|bola|bataya|samjhaya|likha)|(?:bahut|bohot|kya) (?:accha|acha|badhiya|badiya|mast|sundar) (?:kaam|post|samjhaya|likha|kiya|bataya))\b|शाबाश/iu;
/** Words for a teacher: every sentence that judges them is taken out, and their name never stands there bare. Empty when nothing is left to say. */
export function toTeacher(text: string, name: string) {
  const first = firstName(name), safe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), rest = name.trim().split(/\s+/).slice(1).map(safe).join("|");
  const said = text.split(/(?<=[.!?…।])\s+/).filter((s) => !VERDICT.test(s)).join(" ").trim(); if (!said) return "";
  const called = said.replace(new RegExp(`(?<![\\p{L}\\p{N}_@])${safe(first)}${rest && `(?:\\s+(?:${rest}))*`}(?:[\\s-]*(?:ji|sir|ma['’]?am|madam))?(?![\\p{L}\\p{N}_])`, "gu"), `${first} ji`);
  return called.includes(`${first} ji`) ? called : `Namaste ${first} ji. ${called}`;
}

/** "I'm sorry" in Hindi says whether a man or a woman is speaking, and she is neither. */
const SORRY = /\b(?:(?:main|mein) )?(?:maafi|mafi|maafee) (?:chah|maang|mang)t[aei] (?:hoon|hun|hu)\b/gi;
/** She is told to use none, and sometimes one slips in. */
const EMOJI = /\s*\p{Extended_Pictographic}[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f]*/gu;
/** News that only the institute can give. She doesn't know it, and a learner would believe her. Saying that she can't know, or whom to ask, is fine. */
const OFFICE = /\b(?:exams?|tests?|quiz(?:zes)?|class(?:es)?|lectures?|results?|deadlines?|due dates?|fees?|certificates?|placements?|holidays?|pariksha|kaksha)\b/i, DECIDED = /\b(?:cancell?ed|cancel (?:ho|hai|kar)|postponed|rescheduled|preponed|called off|leaked|leak ho|waived|chh?utti|holiday (?:hai|tomorrow|today)|no (?:class|exam|test) (?:today|tomorrow)|nahi (?:hoga|hogi|honge)|(?:is|are|has been|have been) (?:moved|shifted|extended)|everyone (?:has )?pass(?:ed|es)|sab pass|full marks for (?:all|everyone))\b/i;
const UNSURE = /\b(?:can(?:no|['’])t (?:see|know|tell)|don['’]t know|do not know|no idea|not sure|ask|check (?:with|in|the)|pata nahi|nahi pata|poochh?|puchh?|teacher se|office se)/i;
export const soundsOfficial = (text: string) => text.split(/(?<=[.!?…।])\s+|\n/).some((s) => OFFICE.test(s) && DECIDED.test(s) && !UNSURE.test(s) && !s.trim().endsWith("?"));
/** What the AI wrote, made safe to show: no links of its own, no emojis, no formatting marks, no label in front, and it ends where a sentence does. */
export function tidy(text: string, max: number) {
  // Code between backticks stays letter for letter: the ** in n ** 2 isn't a mark for bold.
  const kept: string[] = [], hide = text.replace(/`[^`\n]+`/g, (c) => `\u0001${kept.push(c) - 1}\u0001`);
  const t = noKin(hide.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\b(?:https?:\/\/|www\.)\S+/gi, "").replace(EMOJI, "").replace(/\*\*|__|^#{1,4}\s/gm, "").replace(/^\s*aethria( ai)?\s*:\s*/i, "").replace(/\s*—\s*/g, ", ").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/[ \t]{2,}/g, " ").replace(SORRY, (s) => (/^\p{Lu}/u.test(s) ? "Maaf kijiye" : "maaf kijiye")).trim()).replace(/\u0001(\d+)\u0001/g, (_, n: string) => kept[Number(n)]!);
  if (t.length <= max) return t;
  const cut = t.slice(0, max), end = Math.max(...[". ", "! ", "? ", "\n", "। "].map((m) => cut.lastIndexOf(m)));
  return (end > max * 0.5 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(" "))}…`).trim();
}
