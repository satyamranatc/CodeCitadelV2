/** Posts that say nothing: a greeting on its own, "ok", or random keys. The AI judges everything else. */
const EMPTY = new Set(`hi hii hello hlo helo hey heyy hy yo sup hola namaste namaskar salam pranam ram radhe bhai bhaiya bro sis dear friends friend guys all everyone everybody sir mam maam madam sabko sab log dosto yaar
good gud morning mrng afternoon evening evng night nyt day gm gn ga ge ok okay okk k kk hmm hm hmmm yes no ya yeah haan han nahi nhi test testing check checking post first one nothing kuch kaise ho kaisi how are you r u what is up whats wassup kya haal hai hal chal raha kya kr kar rahe rhe ho please like follow me back ha haha lol lmao a the and to my this
हाय हेलो हैलो नमस्ते नमस्कार राम राधे भाई दोस्तों सब सबको सुप्रभात शुभ रात्रि कैसे हो कैसी क्या हाल है ठीक हां नहीं`.split(/\s+/));
const squash = (w: string) => w.replace(/(.)\1{2,}/gu, "$1");
/** Two letters in a row that real words rarely have this many of: "asdfgh", "jkldfj". */
const MASH = /^(?:[qwrtpsdfghjklzxcvbnm]{6,}|(?:asdf|qwer|zxcv|hjkl|sdfg|dfgh|fghj)\w*)$/;
export function lowEffort(text: string) {
  const bare = text.replace(/https?:\/\/\S+/g, " link ").replace(/#[\p{L}\p{N}_]+/gu, " "), words: string[] = bare.toLowerCase().match(/[\p{L}\p{M}\p{N}']+/gu) ?? [];
  if (words.includes("link")) return false;
  const real = words.filter((w) => { const s = squash(w); return !EMPTY.has(w) && !EMPTY.has(s) && !/^\d+$/.test(w) && !MASH.test(w); });
  return real.join("").length < 6;
}
