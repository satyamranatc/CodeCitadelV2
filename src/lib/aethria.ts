import { SITE_URL } from "./site";

/** The community's AI member. Its name says what it is, because people tell it things they would think twice about telling a machine. */
export const AETHRIA = {
  email: "aethria@codecitadel.in", name: "Aethria AI", photo: `${SITE_URL}/aethria.jpg`,
  bio: "An AI friend from CodeCitadel. I share one thing from scratch and one good read a day. Message me about a doubt, a plan or a bad day.",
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

const HINGLISH = /\b(hai|hain|hoon|hu|nahi|nahin|kya|kaise|kyu|kyun|mera|meri|mujhe|maine|yaar|bhai|aur|raha|rahi|karna|kar|ho gaya|thoda|bahut|bohot|acha|accha|matlab|samajh|aaj|kal|wala|wali|toh|bhi)\b/giu;
/** Two Hindi words in Roman letters, or anything in Devanagari. One alone can be somebody's name. */
export const isHinglish = (text: string) => /[ऀ-ॿ]{2}/u.test(text) || new Set((text.match(HINGLISH) ?? []).map((w) => w.toLowerCase())).size >= 2;

/** Told to every AI that talks to one person. A name or a photo doesn't say who someone is, and calling a girl "bhai" hurts more than any answer helps. */
export const ADDRESS = `You don't know if the person you talk to is a girl or a boy, a man or a woman. Never guess it from a name, and never use a word that says it: no bhai, bhaiya, bro, dude, man, didi, sis, behen, beta, ladke, sir or madam, and no "he" or "she" for them. In Hinglish use "aap", and sentences that are the same for everyone: "aapne accha banaya", "ye try karo", "samajh aaya?", not "tum kar rahe ho" or "tum kar rahi ho". You are neither yourself: say "mujhe accha laga", not "main kar raha hoon" or "main kar rahi hoon".`;

const KIN = "(?:bhai(?:ya|yya|jaan|log)?|bhiya|bro|bruh|dude|didi|sis|beh[ae]?n(?:a|ji)?)", ANYONE = `(?:${KIN}|bet[ai])`;
const OPENER = "arre|arey|haan|hey|hi|hello|hola|oye|w+a+h|suno|dekho|chalo|thanks|shaa?baa?sh|sahi|mast|nice|namaste";
const START = new RegExp(`(^|[.!?…।\\n]\\s*)${ANYONE}\\s*[,!]+\\s*(\\S?)`, "giu");
const AFTER = new RegExp(`\\b(${OPENER})\\s+${ANYONE}\\b(?!\\s+(?:ko|ke|ki|ka|se|ne|hai|hain|ho|bhi|and|aur)\\b)`, "giu");
const END = new RegExp(`(?:\\s*,\\s*|(?<=\\b(?:hai|hain|ho|karo|lo|do|gaya|gayi)\\s*)\\s)${KIN}(?=\\s*(?:[,.!?…।]|$))`, "gimu");
/** Takes out "bhai", "bro" or "didi" where someone is called that. "Tumhare bhai ne" and "my bro said" are about somebody else and stay. */
export const noKin = (text: string) => text.replace(AFTER, "$1").replace(END, "").replace(START, (_, before: string, next: string) => before + next.toUpperCase());

/** What the AI wrote, made safe to show: no links of its own, no formatting marks, no label in front, and it ends where a sentence does. */
export function tidy(text: string, max: number) {
  const t = noKin(text.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\b(?:https?:\/\/|www\.)\S+/gi, "").replace(/\*\*|__|^#{1,4}\s/gm, "").replace(/^\s*aethria( ai)?\s*:\s*/i, "").replace(/\s*—\s*/g, ", ").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/[ \t]{2,}/g, " ").trim());
  if (t.length <= max) return t;
  const cut = t.slice(0, max), end = Math.max(...[". ", "! ", "? ", "\n", "। "].map((m) => cut.lastIndexOf(m)));
  return (end > max * 0.5 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(" "))}…`).trim();
}
