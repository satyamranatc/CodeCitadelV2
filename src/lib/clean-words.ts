/**
 * The first check on anything written in the community: plain abuse in English, Hindi and Hinglish, however it is dressed up.
 * Only words with no innocent meaning are here. "sex" is a column in a data set and "kutta" is a dog, so those are left to the AI,
 * which reads the whole sentence (src/server/moderate.ts).
 */
/** Refused anywhere inside a word. */
const PARTS = ["fuck", "chutiy", "chootiy", "madarch", "madrch", "maderch", "behench", "bahench", "bhench", "bhosd", "bhosad", "gaandu", "randikhan", "jhaatu", "jhantu", "lavde", "lawde", "lauda", "lawda", "loudey", "motherf", "porn", "xvideo", "xnxx", "blowjob", "handjob", "asshole", "nigger", "nigga", "dickhead", "cocksuck", "cumshot", "hentai", "onlyfans", "sexchat", "sexting", "deepthroat", "bhosri", "betichod", "gandmar", "gaandmar", "randwa", "penchod", "bhikarchot", "zavadya", "jhavadya", "bokachoda", "khankir", "thevdiya", "thevidiya",
  "चूतिय", "चुतिय", "मादरचोद", "बहनचोद", "भेनचोद", "भैंचोद", "भोसड", "भोसडी", "गांडू", "लौड", "लवडे", "हरामजाद", "रंडीखान", "झांटू"];
/** Refused only as a whole word, since they sit inside harmless ones: "gand" in Gandhi, "ass" in class, "randi" in randint. */
const WHOLE = ["bitch", "bitches", "bastard", "slut", "whore", "cunt", "dick", "pussy", "wank", "wanker", "boobs", "boobies", "nudes", "milf", "retard", "faggot", "bsdk", "bkl", "mkc", "tmkc", "bhsdk", "mkb", "gand", "gaand", "gandu", "gaandmasti", "chut", "choot", "chodu", "choda", "chodna", "chudai", "chod", "lund", "loda", "lodu", "lodo", "randi", "raand", "rakhail", "harami", "haramzada", "haramzade", "haramkhor", "kamina", "kamine", "kaminey", "jhaat", "jhant", "tatti", "hijra", "bhadwa", "bhadwe", "bhadve", "ass", "arse", "horny", "tits", "boob", "nangi", "chuche", "chuchi", "fuddu", "phuddu", "phuddi", "pencho", "punda", "lanja", "lawde",
  "चूत", "चुत", "लंड", "गांड", "रंडी", "हरामी", "कमीना", "कमीने", "चोद", "चोदू", "चुदाई", "झाट", "झांट", "भडवा", "भडवे", "भाडवे", "छिनाल"];

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s", "!": "i", "|": "i" };
const runs = (s: string) => s.replace(/(.)\1+/gu, "$1");
const same = (word: string, bad: string) => word.length === bad.length && [...word].every((c, i) => c === "*" || c === bad[i]);

function plain(text: string) {
  return text.normalize("NFKC").toLowerCase()
    .replace(/[​-‏⁠﻿­]/gu, "") // invisible characters
    .replace(/़/gu, "").replace(/ँ/gu, "ं") // Hindi dots that people write either way
    .normalize("NFD").replace(/[̀-ͯ]/gu, "").normalize("NFC").replace(/़/gu, "");
}
/** The bad word found, or null. */
export function badWord(text: string): string | null {
  const t = plain(text), found = t.match(/[\p{L}\p{M}\p{N}@$!|*]+/gu) ?? [];
  // "f u c k" and "f.u.c.k" are put back together.
  const spaced = (t.match(/(?<![\p{L}\p{M}\p{N}])(?:[\p{L}@$!*][\s._\-,]+){2,}[\p{L}@$!*](?![\p{L}\p{M}\p{N}])/gu) ?? []).map((s) => s.replace(/[\s._\-,]+/g, ""));
  for (const raw of [...found, ...spaced]) {
    const letters = (raw.match(/\p{L}/gu) ?? []).length;
    if (!letters) continue;
    // Numbers stand for letters only between letters or with signs, so "a1" and "h264" stay as they are.
    const word = raw.replace(/[|!]+$/g, "").replace(/[013457@$!|]/g, (c) => LEET[c]!), forms = new Set([word, raw.replace(/^\*+|\*+$/g, ""), ...(/(.)\1\1/u.test(word) || /(.)\1/u.test(word) ? [runs(word)] : [])]);
    for (const w of forms) {
      const squeezed = w === runs(word) && w !== word;
      const part = PARTS.find((b) => w.includes(b) || (squeezed && w.includes(runs(b)) && runs(b).length >= 4) || (w.includes("*") && same(w, b)));
      if (part) return part;
      const whole = WHOLE.find((b) => w === b || (squeezed && /(.)\1\1/u.test(word) && w === runs(b) && b.length > 3) || (w.includes("*") && letters >= 2 && same(w, b)));
      if (whole) return whole;
    }
  }
  return null;
}
