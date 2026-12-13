import { expect, test } from "vitest";
import { badWord } from "@/lib/clean-words";

test("abuse is caught in English, Hindi and Hinglish, however it is written", () => {
  for (const t of ["fuck this", "FUUUUCK", "f*ck you", "f u c k", "f.u.c.k", "fu​ck", "sh you b!tch", "a$$hole", "tu chutiya hai", "Chuuutiya", "ch00tiya", "madarchod", "b h o s d i k e", "bsdk", "gaandu kahin ka", "harami", "तू चूतिया है", "मादरचोद", "भोसड़ी के", "गाँडू", "हरामज़ादे", "रंडी", "#bhosdike"]) expect([t, badWord(t)]).toEqual([t, expect.any(String)]);
});
test("ordinary class talk, names and code go through", () => {
  for (const t of ["Today's class passed my assignment", "Mahatma Gandhi Road, Gandhinagar", "Coconut chutney with dosa", "Kal chutti hai kya?", "random.randint(1, 6)", "Scunthorpe and Sussex", "df.groupby('sex').mean()", "Mera kutta bahut pyara hai", "assert x == 1; class Grass: pass", "cocktail sort, bubble sort", "for (let i = 0; i < 5; i++) console.log(a[i]);", "a * b * c", "int **ptr = &p;", "x y z", "a, b, c = 1, 2, 3", "** bold **", "h264 and mp3 at 5pm", "आज की क्लास में लूप सीखा", "मुझे चुनना है", "good job!!! soooo nice", "Analytics for beginners", "Dickens wrote it", "लंदन घूमने गए", "n!/(n-r)!"]) expect([t, badWord(t)]).toEqual([t, null]);
});
