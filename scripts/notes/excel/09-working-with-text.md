# Working With Text
part: Formulas
> Clean names, cut codes into pieces and join words together, without typing anything again.
---
Rohan wants to send a message to all the students of his coaching class. The names come from an online form. `  asha   verma `. `BILAL KHAN`. `divya rao`. If he sends "Dear BILAL KHAN", it sounds as if he were shouting.

So he begins to type the names again. After thirty of them he looks up and sees that there are 470 left. *Nahi yaar.*

There's a set of small functions for exactly this. Each of them can do only one thing: make letters big, cut spaces, cut out a piece, glue two pieces together. None of them is difficult. The art lies in putting them in a row.

## Words are data too
Half of all data is words: names, cities, codes, e-mail addresses. And words are messier than numbers. Look at the sheet `Names`:

@art cellgrid
{"rows":[["Raw name","Code","Email"],["··asha···verma·","IND-2026-014","asha@shop.example"],["BILAL KHAN","BPL-2026-007","bilal.k@mail.example"],["divya rao","IND-2025-112","divya@shop.example"]],"on":["A2"]}
The dots stand for spaces you can't see in Excel. The first name has spaces in front, in the middle and behind.
@end

## Capital letters, small letters
| Function | Makes |
|---|---|
| `UPPER` | ALL CAPITALS |
| `LOWER` | all small |
| `PROPER` | First Letter Of Each Word |

```excel Names
=PROPER(A3)
>> Bilal Khan
```

PROPER isn't perfect, though. It makes a capital after every space, dash and apostrophe. `mcdonald` becomes `Mcdonald`, and `asha's` becomes `Asha'S`. For a list of names it's right in 98 of 100 cases. Look over the rest with your own eyes.

## Spaces you can't see: TRIM
`"asha"` and `"asha "` look the same to you. For Excel they're two different people. This is the reason for half of all "but it's right there, why can't it find it?" moments.

`TRIM` takes away the spaces at the start and the end, and leaves one between words. `LEN` counts the characters, so it can prove that something was there:

```excel Names
=LEN(A2)
>> 15
```

```excel Names
=LEN(TRIM(A2))
>> 10
```

Five invisible spaces are gone. Now put both machines together, one inside the other:

@art show
{"rows":[["Raw name","Clean name"],["··asha···verma·",""]],"steps":[{"say":"This is what came in. Each dot is a space that you can't see in Excel.","at":"A2"},{"say":"TRIM first: the spaces at both ends go, and between the words only one stays.","at":"B2","bar":"=TRIM(A2)","set":{"B2":"asha·verma"}},{"say":"Then PROPER around it: a big letter for each word.","at":"B2","bar":"=PROPER(TRIM(A2))","set":{"B2":"Asha·Verma"},"paint":{"B2":"good"}}]}
Two small machines in a row. Excel starts with the inner one.
@end

```excel Names
=PROPER(TRIM(A2))
>> Asha Verma
```

::: class
TRIM is the barber and PROPER is the ironed shirt. First cut away what's too much, then make it look good. After that, the name can go to the interview.
:::

### How two machines fit together
Let's take `=PROPER(TRIM(A2))` apart once, because from here on you'll do this all the time.

1. Excel looks for the innermost bracket. That's `A2`, the raw name.
2. `TRIM` gets it and gives back `asha verma`.
3. `PROPER` gets *that* and gives back `Asha Verma`.

So you read the formula from the inside out, although you wrote it from left to right. Does the order matter? In this case not. In others, very much. When you're not sure, ask yourself what each machine gets *handed over*.

### Try it: clean three names
@sheet Names A1:D4
{"q":"Clean the three names: TRIM first, then PROPER. Write the formulas in B2 to B4.","rows":[["Raw name","Clean name"],["  asha   verma "],["BILAL KHAN"],[" divya rao"]],"do":{"B2":"=PROPER(TRIM(A2))","B3":"=PROPER(TRIM(A3))","B4":"=PROPER(TRIM(A4))"},"hints":{"B2":"One function inside the other: PROPER(TRIM(A2)).","B3":"The same with A3.","B4":"The same with A4."}}
Try =LEN(A2) in a free cell as well. You'll see how many characters were hiding there.
@end

## Cutting a piece out
The code `IND-2026-014` holds three facts: the city, the year and a number. You want them in separate columns.

@art cells
{"items":[{"name":"IND-2026-014 has 12 characters","cells":["I","N","D","-","2","0","2","6","-","0","1","4"],"hot":[4,5,6,7],"note":"MID starts at character 5 and takes 4. Here the first box is number 1."}]}
Count the boxes from the left, starting with 1.
@end

```excel Names
=LEFT(B2,3)
>> IND
```

```excel Names
=RIGHT(B2,3)
>> 014
```

```excel Names
=MID(B2,5,4)
>> 2026
```

`LEFT(text, how many)`, `RIGHT(text, how many)`, `MID(text, start, how many)`.

MID confuses many people, so here it is letter by letter:

@art show
{"plain":true,"rows":[["1","2","3","4","5","6","7","8","9","10","11","12"],["I","N","D","-","2","0","2","6","-","0","1","4"]],"cols":[1,1,1,1,1,1,1,1,1,1,1,1],"steps":[{"say":"The code IND-2026-014, one letter in each box. Above it, the number of the box.","at":"A2"},{"say":"LEFT takes 3 from the left: IND.","at":"A2","bar":"=LEFT(\"IND-2026-014\",3)","look":["A2:C2"],"paint":{"A2":"good","B2":"good","C2":"good"}},{"say":"RIGHT takes 3 from the right: 014.","at":"L2","bar":"=RIGHT(\"IND-2026-014\",3)","look":["J2:L2"],"paint":{"A2":"","B2":"","C2":"","J2":"good","K2":"good","L2":"good"}},{"say":"MID wants to know where to begin. Box 5. And how many? 4.","at":"E2","bar":"=MID(\"IND-2026-014\",5,4)","look":["E2:H2"],"paint":{"J2":"","K2":"","L2":"","E2":"good","F2":"good","G2":"good","H2":"good"}}]}
Count the boxes with your finger, and MID is easy.
@end

@art shot
{"shot":"text-functions","alt":"Seven text formulas, each beside its result: IND, 014, 2026, 15, 10, Asha Verma and mail.example."}
The same formulas in real Excel. Left the result, right the formula that made it.
@end

::: mistake
Counting with a piece you cut out. `MID` gives you the *word* 2026, not the number. It stands on the left side. If you want to calculate with it, turn it into a number: `=VALUE(MID(B2,5,4))`.
:::

## Where is the @?
Codes always have the same length. E-mail addresses don't. So first ask where the `@` is, with `FIND`:

```excel Names
=FIND("@",C2)
>> 5
```

The `@` is the fifth character. So the name is everything before it, which is four characters:

Why the `-1`? Because we want to stop *before* the @. If you leave it out, you get `asha@`. Whenever you cut at a sign, ask yourself: should the sign come along or not?

```excel Names
=LEFT(C2,FIND("@",C2)-1)
>> asha
```

And the part behind it starts one after it. We ask for 50 characters, because "too many" is no problem. Excel just stops at the end.

```excel Names
=MID(C3,FIND("@",C3)+1,50)
>> mail.example
```

`FIND` cares about capital letters. Its brother `SEARCH` doesn't.

## Joining: &
The `&` sign glues pieces together. Everything that isn't a cell goes in quotes, spaces too.

```excel Names
="Hello "&PROPER(TRIM(A2))&", your code is "&B2
>> Hello Asha Verma, your code is IND-2026-014
```

That's how one list becomes a hundred personal messages.

Look at the two pieces in quotes, `"Hello "` and `", your code is "`. The space after Hello and the one at the end of the second piece are typed inside the quotes. If you forget them, everything sticks together: `HelloAsha Verma`. Excel glues exactly what you give it, not a crumb more.

For a whole range, `TEXTJOIN` is easier. You give it the glue, then `TRUE` to leave out empty cells, then the range. It needs Excel 2019 or newer, and it works in the free web version.

```excel Marks
=TEXTJOIN(", ",TRUE,A2:A5)
>> Asha, Bilal, Chetan, Divya
```

## Numbers inside a sentence: TEXT
Glue a date to a word, and you get a surprise:

```excel Dates
="Due on "&(B2+C2)
>> Due on 46057
```

The date lost its clothes. `TEXT` puts them on again, and you say which ones:

```excel Dates
="Due on "&TEXT(B2+C2,"d mmm yyyy")
>> Due on 4 Feb 2026
```

It works for money too: `TEXT(1500,"#,##0")` gives 1,500.

## Swapping pieces: SUBSTITUTE
Phone numbers, one with a space, one with a dash. Take the dashes out by swapping them for nothing:

And if both can happen, a space *and* a dash? Put one SUBSTITUTE inside the other: `=SUBSTITUTE(SUBSTITUTE(C4,"-","")," ","")`. The inner one sweeps out the dashes, the outer one the spaces.

```excel Messy
=SUBSTITUTE(C4,"-","")
>> 9826033333
```

## No formula at all: Flash Fill
Excel can also learn by watching. Next to the names, type the first name of the first person yourself. Go to the cell below, and on the Data tab choose **Flash Fill**, or press **Ctrl E**.

@art shot
{"shot":"flash-fill","alt":"Column H is filled with the first names: Asha, Bilal, Chetan, Divya, Divya, Esha, Farhan, Gauri.","marks":[[775,277,"I typed only this one."],[775,440,"Flash Fill saw the pattern and wrote the other seven."]]}
Show it once, and it copies the idea. Check a few rows afterwards, because it is guessing.
@end

@art shot
{"shot":"data-more","alt":"The three dots at the end of the Data tab are open, with Flash Fill and Remove Duplicates in the list.","marks":[[1027,108,"In a narrow window Flash Fill hides behind the three dots of the Data tab."],[1117,390,"Here it is."]]}
Remove Duplicates lives in the same list. You will need it in the chapter on cleaning.
@end

Flash Fill writes plain text, not formulas. If the name changes later, the result doesn't. For a list that grows every day, use formulas.

### New versions: split and cut with one word
Microsoft 365 and the free web version have three newer helpers. With them you hardly need FIND any more:

- `=TEXTBEFORE("asha@shop.example","@")` gives `asha`.
- `=TEXTAFTER("asha@shop.example","@")` gives `shop.example`.
- `=TEXTSPLIT("Asha Verma"," ")` puts the two words into two cells.

They're a pleasure. But people with Excel 2021 or older see only `#NAME?`. If your file goes to many hands, stay with LEFT, MID and FIND.

## Practice

::: quiz
? What does `TRIM` do?
- It makes all letters small
+ It takes away the spaces that are too many
- It deletes all spaces
- It cuts off the first letter
= One space between the words stays. All the others go.
? What does `=MID("PUNE-411",6,3)` give?
# 411
! Names =MID("PUNE-411",6,3)
= P, U, N, E and the dash are five. The sixth character is the first 4.
? The result of `=LEFT(B2,4)` stands on the left side of the cell, although it's 2026. Why?
- The column is too wide
+ It's text, because LEFT always gives text
- Excel made a mistake
- 2026 is a date
= Cut-out pieces are words. VALUE turns them into numbers.
? In `="Hello"&A2`, name and Hello stick together. What do you change?
- `="Hello"+A2`
- `=Hello &A2`
+ `="Hello "&A2`
- `="Hello"&&A2`
= The space belongs inside the quotes.
? How many characters does `asha verma` have?
# 10
! Names =LEN(TRIM(A2))
= Four, one space, five. The space counts too.
? Which key starts Flash Fill?
- Ctrl T
- Ctrl F
+ Ctrl E
- Ctrl Z
= Type the first one yourself, go one cell down and press Ctrl E.
? The names in your list change every day. Formula or Flash Fill?
+ Formula
- Flash Fill
- Both are the same
- Neither
= Flash Fill writes plain text once. A formula follows every change.
:::

@file tasks
::: ask Why does "Indore" sometimes not match "Indore"?
One of them has a space you can't see, usually at the end. Compare them with LEN, and clean both with TRIM.
:::
::: ask What does =LEFT("Computer",4)&"any" give?
Company. LEFT cuts out `Comp`, and the `&` glues `any` to it.
:::
::: ask Interview: how do you split "Asha Verma" into first name and last name?
With a formula: `=LEFT(A2,FIND(" ",A2)-1)` for the first name, and `=MID(A2,FIND(" ",A2)+1,50)` for the rest. Without a formula: Flash Fill, or Split Text to Columns on the Data tab with a space as the separator.
:::
::: ask Interview: what is the difference between FIND and SEARCH?
Both give the position of a text inside another. FIND makes a difference between capital and small letters. SEARCH doesn't, and it also accepts wildcards such as * and ?.
:::
::: try From BPL-2026-007 make the text "Member 007 from BPL".
`="Member "&RIGHT(B3,3)&" from "&LEFT(B3,3)`
:::

### A "stupid" question: Asha and Asha are the same, but Excel says no!
There's a space hiding behind one of them. You can't see it, Excel can. `TRIM` sweeps it away. Nine out of ten "but they ARE the same!" end like this.

::: remember
**TRIM** first, always. **LEFT, MID, RIGHT** cut, **&** glues, **FIND** tells you where.
:::
