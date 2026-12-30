/**
 * What somebody may tell Aethria to do. Orders are heard in English, in Hinglish and in Hindi letters, and are followed at once, without asking the AI.
 * Anything that isn't clearly one of these is a question, and goes to the AI as before.
 */
import type { ActName } from "./aethria-acts";
import { inCrisis } from "./aethria";
import { labFor } from "./lab";
import { thingsIn, type ThingName } from "./things";

export type Order =
  | { do: "come" | "home" | "around" | "hide" | "stop" | "next" | "back" | "again" | "portal" | "board-away" | "apart" | "together" | "clear" | "catch" | "photo" } | { do: "act"; act: ActName } | { do: "summon"; things: ThingName[]; thrown: boolean }
  | { do: "lab"; id: string } | { do: "play"; name: "quiz" | "catch" | "copy" | "draw" | "hold" | "chase" | "portal" | "summon" | "lab"; subject?: string } | { do: "teach"; topic: string; /** A question. When we have nothing on it ourselves, it is asked as it was said. */ asked?: boolean };

/** Orders that are the same few words each time. The others name a topic or a thing, which the browser often mishears, so they wait for Whisper. */
export const isPlain = (o: Order) => !["teach", "summon", "lab", "play"].includes(o.do);

const SHOW = /\b(show|bring|give|get|call|summon|create|make|open|put|throw|toss|want|dikha\w*|lao|la do|de do|dedo|bana\w*|bula\w*|phe?nk\w*|chahiye)\b|दिखा|लाओ|ला दो|दे दो|बना|बुला|फेंक|चाहिए/i, THROW = /\b(throw|toss|phe?nk\w*|play catch)\b|फेंक/i;
const LEARN = /^(?:(?:ok|okay|hey|hi|please|aethria|accha|achha|so|now|ab)[ ,]+)*(?:can you |could you |will you |i want to |i wanna |mujhe )?(?:(?:let ?'?s |let us )?(?:learn|study|understand)(?: about)?|teach(?: me)?(?: about)?|(?:draw|make|create|show|show me|give me)(?: me)?(?: an?| the)? (?:mind ?map|diagram|flow ?chart)(?: of| for| about| on)?|explain(?: me)?(?: about)?|samjhao|sikhao)\s+(?:the |a |an |about |this |how )*(.{2,70}?)(?: to me| please| now)*[.!?]*$/i;
const LEARN_HI = /^(?:(?:mujhe|mereko|hume|humein|aethria|please|accha)\s+)*(.{2,60}?)\s+(?:ke baare mein |ke bare mein |ke baare me |ke bare me )?(?:samjhao|samjha do|samjhaiye|sikhao|sikha do|sikhaiye|padhao|padha do|bata do|batao|bataiye)[.!]*$/i, LEARN_DEV = /^(?:मुझे\s+)?(.{2,60}?)\s+(?:के बारे में\s+)?(?:समझाओ|समझा दो|समझाइए|सिखाओ|सिखा दो|सिखाइए|पढ़ाओ|बताओ|बताइए)[।.!]*$/;
const SUBJECTS: [RegExp, string][] = [[/python/i, "python"], [/java(?!script)/i, "java"], [/\b(html|css|web|javascript)\b/i, "web"], [/\bsql|database/i, "sql"], [/\bdata\b/i, "data analysis"], [/computer/i, "computers"]];
const RULES: [RegExp, Order][] = [
  [/^(?:please )?(?:stop|wait|enough|quiet|pause|bas|ruko|ruk jao|chup)(?: it| now| please| talking| ab| karo)*$|^(?:रुको|बस|चुप|रुक जाओ)$/, { do: "stop" }],
  [/\b(come|sit|stand|jump|land|fly)\b.*\b(on|to|in|into|onto)\b.*\b(my )?(hand|palm)|haath (pe|par)|hatheli|हाथ (पर|पे)|हथेली|^come (here|to me)$|^(idhar|yahan) aao$/, { do: "come" }], [/\b(go home|go back to your place|get off|go down|wapas jao|niche utro)\b|वापस जाओ/, { do: "home" }],
  [/\b(fly|go|move|run|circle|spin)\b.*\b(around|round) me\b|(mere|mera) (aas ?paas|chakkar|around|charo)|मेरे (आसपास|चारों)|चक्कर/, { do: "around" }], [/\bhide\b|chhup|chhip|छुप|छिप|peek ?a ?boo/, { do: "hide" }],
  [/\b(magic )?portals?\b|\banother world\b|dusri duniya|पोर्टल|दूसरी दुनिया/, { do: "portal" }], [/\b(take|pull) (it|this|that) apart\b|\bexplode\b|khol ke dikhao/, { do: "apart" }], [/\b(put|bring) (it|this|that) (back )?together\b|wapas jodo/, { do: "together" }],
  [/^(?:next|go on|continue|next step|aage|aage badho|aage chalo|agla)$|^(?:आगे|अगला)$/, { do: "next" }], [/^(?:back|go back|previous|last step|peeche|pichla)$|^(?:पीछे|पिछला)$/, { do: "back" }], [/^(?:again|repeat|say that again|once more|phir se|dobara|phir se bolo)$|^(?:फिर से|दोबारा)$/, { do: "again" }],
  [/\b(close|remove|hide|clear) the (board|lesson|diagram|map)\b|board (hatao|band karo)/, { do: "board-away" }], [/\b(clear|remove|clean) (everything|all|the room|them all|all of them)\b|sab hatao|सब हटाओ/, { do: "clear" }], [/\btake (a|our) (photo|picture|selfie)\b|photo (lo|kheecho|khicho)|फोटो (लो|खींचो)/, { do: "photo" }],
  [/\blet'?s play catch\b|\bplay catch\b/, { do: "catch" }], [/\bcatch me\b|\bi('ll| will| want to) catch you\b|pakdo|पकड़ो/, { do: "play", name: "chase" }], [/\bword (catcher|game)\b|catch (the )?words/, { do: "play", name: "catch" }], [/\b(mirror|copy) me\b|meri nakal|मेरी नकल/, { do: "play", name: "copy" }], [/\b(air ?drawing|draw in the air|let me draw|i want to draw)\b|hawa (mein|me) (draw|chitra)/, { do: "play", name: "draw" }], [/\bpalm world\b/, { do: "play", name: "hold" }], [/\b(learning lab|open the lab)\b/, { do: "play", name: "lab" }],
  [/\bdance\b|\bnaa?ch|नाच/, { do: "act", act: "dance" }], [/\bsing\b|\bga(na|o)\b|गाना|गाओ/, { do: "act", act: "sing" }], [/\bjump\b|\bkood|कूद/, { do: "act", act: "jump" }], [/\b(spin|turn around)\b|\bghoom|घूम/, { do: "act", act: "spin" }], [/\b(give me a )?hug( me)?\b|gale lag|गले लग/, { do: "act", act: "hug" }], [/\b(go to )?sleep\b|\bso jao\b|सो जाओ/, { do: "act", act: "sleep" }], [/\bwave\b/, { do: "act", act: "wave" }], [/\bstretch\b/, { do: "act", act: "stretch" }],
];
/** Words that make it a question about something, and never an order. */
const ASKS = /^(what|why|how|who|when|where|which|is|are|was|do|does|did|can i|should|kya|kyun|kyu|kaise|kaun|kab|kahan|क्या|क्यों|कैसे|कौन|कब)\b|^(क्या|क्यों|कैसे|कौन|कब)\s/i;
/** "What is recursion", "recursion kya hai". Our own lesson answers it better than a sentence, and costs nothing. */
const WHAT = /^(?:what(?: is|'s| are)|how (?:does|do)) (?:an? |the )?(.{2,48}?)(?: works?)?$/, WHAT_HI = /^(.{2,40}?) (?:kya (?:hai|hota hai|hoti hai|hote hain)|kaise kaam kart[aei] hai|क्या (?:है|होता है|होती है|होते हैं))$/;
const NOT_A_TOPIC = /^(this|that|it|you|he|she|they|we|i|your|my|our|his|her|yeh|ye|aap|tum|mera|meri|tera|आप|तुम|यह|ये|मेरा)(\s|$)|\b(time|date|weather|name|day|today|matter|matlab|wrong|difference|happen\w*|going|up|naam|haal)\b|\d|नाम|हाल/;
/** Words that point back at what was just said: "iske baare mein batao", "explain step 2", "in hindi". They go on with the talk, and never name a new topic. */
const ONE = "(?:step|line|part|point|option|example|question|slide|box|picture|row)s?";
const POINTS_BACK = new RegExp(`^(?:the )?(?:(?:this|that|it|these|those|them|me|main|yeh|ye|yahi|wahi|woh|wo|is|isko|iska|iske|iski|isse|isme|isi|us|usko|uska|uske|uski|aur|phir|fir|dobara|why|kyun?|again|more|another|things?|one more|ek baar|ek aur|इसे|इसको|इसका|इसके|इसकी|यह|ये|वही|उसका|उसके|और|फिर|दोबारा|क्यों|एक बार)(?: .*)?|(?:how|kaise|कैसे)(?: (?:it|this|that|so)(?: .*)?)?|(?:first|second|third|fourth|last|next|previous|other|same|pehla|pehli|doosra|doosri|dusra|dusri|teesra|pichla|agla|पहला|दूसरा|तीसरा)(?: (?:one|wala|wali|waala|वाला|वाली|${ONE}))?|${ONE}(?: (?:\\d+|one|two|three|four|five))?|(?:whole |full )?(?:code|answer|reason|difference|error|mistake|output)|(?:in )?(?:very |more |simple |simpler |easy |basic |thoda )*(?:hindi|english|hinglish|detail|short|simple|simpler|easy|words?|language|हिंदी|हिन्दी|आसान भाषा)(?: (?:mein|me|main|में))?)$`);
const plainly = (said: string) => said.toLowerCase().replace(/[’]/g, "'").replace(/[,!?.।]+/g, " ").replace(/\s+/g, " ").trim();
/** Whether a few typed words go on with the talk, such as "why", "tell me more" or "yes". Anything else that short is most likely the name of a topic. */
export function goesOn(text: string) { const s = plainly(text); return POINTS_BACK.test(s) || ASKS.test(s) || /^(yes|yeah|yep|no|nope|haan?|ha|nahi|nahin|ok|okay|sure|right|wrong|thanks?|thank you|shukriya|dhanyavaad|cool|nice|great|wow|got it|hmm+|really|maybe|samajh|samjha|samjhi|pata|tell|give|show|say|make|explain|go|try|ask|let'?s|i|i'?m|my|you|your|हाँ|हां|नहीं|ठीक|धन्यवाद|समझ)(\s|$)/.test(s); }
export function orderIn(said: string): Order | null {
  // Somebody in danger is never an order. That is answered with care, and by the server.
  if (inCrisis(said)) return null;
  const s = said.toLowerCase().replace(/[’]/g, "'").replace(/[,!?.।]+/g, " ").replace(/\b(hey|ok|okay|please|aethria|etheria|ethria|zara|plz)\b/g, " ").replace(/\s+/g, " ").trim(); if (!s || s.length > 110) return null; const words = s.split(" ").length, asks = ASKS.test(s);
  if (/\b(quiz|sawaal pucho|sawal pucho)\b|क्विज/.test(s) && !asks && words <= 10) return { do: "play", name: "quiz", subject: SUBJECTS.find(([r]) => r.test(s))?.[1] };
  // Short words that are an order by themselves. In a long sentence the same words are part of a story.
  if (!asks && words <= 8) for (const [r, o] of RULES) if (r.test(s)) return o;
  const lab = !asks && words <= 14 ? labFor(s) : null; if (lab && (SHOW.test(s) || LEARN.test(s) || LEARN_HI.test(s) || LEARN_DEV.test(s) || words <= 3)) return { do: "lab", id: lab.id };
  if (!asks && words <= 12) { const things = thingsIn(s); if (things.length && SHOW.test(s)) return { do: "summon", things, thrown: THROW.test(s) }; }
  const what = words <= 8 ? WHAT.exec(s) ?? WHAT_HI.exec(s) : null, thing = what?.[1]?.trim(); if (thing && !NOT_A_TOPIC.test(thing) && !POINTS_BACK.test(thing)) return { do: "teach", topic: thing, asked: true };
  if (words > 14) return null; const m = LEARN.exec(s) ?? LEARN_HI.exec(s) ?? LEARN_DEV.exec(s), topic = m?.[1]?.trim(); return topic && !POINTS_BACK.test(topic) && !/\b(joke|story|time|weather|name|kahani|chutkula|naam)\b|कहानी|चुटकुला|नाम/.test(topic) ? { do: "teach", topic } : null;
}
