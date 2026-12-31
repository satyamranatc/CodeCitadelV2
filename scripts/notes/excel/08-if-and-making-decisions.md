# IF: Let Excel Decide
part: Formulas
> Pass or fail, big or small, pay or wait. How a formula asks a question and gives two different answers.
---
The school office, one day before the results. Four hundred names, and behind each one somebody has to write Pass or Fail. The clerk takes a ruler, so as not to slip into the wrong line. Name, total, think, write. Name, total, think, write. After the lunch break she writes "Pass" behind a boy with 112.

Nobody can think the same thought four hundred times without a mistake. Excel can. You only have to tell it *once* how you decide. That's what this chapter is about: putting a decision into words so clear that a machine can follow it.

## A question with two doors
Ten students, and for each you want the word Pass or Fail. You could do it with your eyes. For a thousand students you'd like some help.

`IF` asks a yes-or-no question. If the answer is yes, it goes through the first door. If not, through the second.

@art flow
{"items":[["The question","Is the total 120 or more?"],["Yes","Write Pass"],["No","Write Fail"]],"plain":true}
A question, an answer for yes, an answer for no. Always three things, always in this order.
@end

```excel Marks
=IF(E2>=120,"Pass","Fail")
>> Pass
```

Read it aloud: "If E2 is at least 120, then Pass, otherwise Fail." The commas are the pauses in the sentence.

There's a small trick for writing your first ones. Say the sentence in your own language before you touch the keyboard. *"Agar total 120 ya zyada hai, toh Pass, nahi toh Fail."* Three parts, two pauses. Then type it: the "agar" becomes `IF(`, each pause becomes a comma, and at the end you close the bracket. If you can't say the sentence, no formula will help you.

@art shot
{"shot":"typing-if","alt":"The IF formula is being typed in F2, next to the total of 253.","marks":[[392,225,"The cell in the question: E2, the total of the three marks."],[815,276,"Question, comma, answer for yes, comma, answer for no."]]}
First add the marks in column E with SUM. Then the question can look at the total.
@end

@art shot
{"shot":"if-done","alt":"Column F shows Pass for eight students and Fail for Esha and Harsh."}
Pulled down to all ten. Esha has 118 and Harsh has 93, so they see Fail.
@end

@art show
{"rows":[["Name","Total","Result"],["Asha","253",""],["Bilal","135",""],["Esha","118",""],["Harsh","93",""]],"steps":[{"say":"The question looks at B2. Is 253 at least 120?","at":"C2","type":"=IF(B2>=120,\"Pass\",\"Fail\")","look":["B2"],"tag":{"B2":"yes"}},{"say":"Yes. So the first answer goes into the cell. Pull it down, and each row asks for itself.","pull":["C2","C5"]},{"say":"Esha has 118. Is that at least 120? No. So she gets the second answer.","at":"C4","bar":"=IF(B4>=120,\"Pass\",\"Fail\")","look":["B4"],"paint":{"C4":"bad"}},{"say":"She writes her test again and has 131. Nobody has to correct the result.","at":"B4","type":"131","paint":{"B4":"gold","C4":"good"}}]}
A decision that you write down once is taken again every time a number changes.
@end

::: class
The guard at a cinema asks one question: do you have a ticket? Yes, go in. No, go to the counter. He asks everyone the same question, and he never gets tired. That's IF, pulled down over 1,000 rows.
:::

## Six ways to compare
| Sign | Means | `253 … 120` |
|---|---|---|
| `>` | more than | TRUE |
| `<` | less than | FALSE |
| `>=` | at least | TRUE |
| `<=` | at most | FALSE |
| `=` | equal to | FALSE |
| `<>` | not equal to | TRUE |

`TRUE` and `FALSE` are Excel's words for yes and no. You can see them yourself. Type only the question:

That's worth a moment, because it takes away the mystery of IF. IF doesn't *think*. The question in its first place becomes TRUE or FALSE, and IF only looks at which of the two it is. So whenever an IF does something strange, take its question out, put it into a free cell with `=` in front, and see what comes out. Usually you've found the problem then.

Words can be compared too: `=A2="Asha"`. Capital letters make no difference here, but a space at the end does.

```excel Marks
=E6>=120
>> FALSE
```

::: mistake
Mixing up `>` and `>=`. "You need 120 to pass" means that 120 itself is a pass. With `E2>120`, the student with exactly 120 fails, and their parents will come to see you. Always test the number on the edge.
:::

## Words in quotes, numbers without
`"Pass"` has quotes because it's a word. A number has none. If you write `"120"` with quotes, Excel compares with a word and the answer is wrong.

Which quotes, by the way? The straight ones from the keyboard: `"`. If you copy a formula from a website or from WhatsApp, you often get curly ones, and Excel answers with an error. Delete them and type them again.

Two quotes with nothing between them, `""`, mean "show nothing". It's handy for rows that aren't filled in yet:

```excel Marks
=IF(C7="","Absent",C7)
>> Absent
```

The answers can also be sums. A shop gives 10% off from 300 rupees:

```excel Bill
=IF(D2>=300,D2*(1-10%),D2)
>> 432
```

Look at what stands in the second place there: not a word, but a whole calculation. IF doesn't mind. In each of its three places you may write anything you could write behind an equals sign. Even another IF, and that brings us to the next step.

## More than two answers
Grade A from 240, B from 180, C from 120, otherwise Fail. The old way is to put a new IF behind the "no" door:

```excel Marks
=IF(E4>=240,"A",IF(E4>=180,"B",IF(E4>=120,"C","Fail")))
>> B
```

@art stairs
{"items":[["Fail","Below 120"],["C","From 120"],["B","From 180"],["A","From 240"]],"up":"Total marks","over":"Total marks go up"}
Excel starts at the top step and goes down until one fits. So write the highest limit first.
@end

The way through this formula is easier to see than to explain:

@art film
{"film":"grades"}
Watch where Excel stops. After the first yes, it doesn't read on.
@end

Count the brackets at the end: three times IF, three times closed.

Here's how to write such a long formula without losing your mind. Don't write it from left to right. Build it from the inside:

1. Begin with the last question: `IF(E4>=120,"C","Fail")`. Test it.
2. Put the next one around it: `IF(E4>=180,"B", …)`, with the first one in the place of the dots. Test it.
3. And once more: `IF(E4>=240,"A", …)`.

Three small steps, and after each of them you know that it works.

Newer versions have **IFS**, which reads like a list. It works in Excel 2019, 2021, Microsoft 365 and in the free Excel for the web.

```excel Marks
=IFS(E4>=240,"A",E4>=180,"B",E4>=120,"C",TRUE,"Fail")
>> B
```

The `TRUE` at the end means "in every other case".

::: mistake
Starting with the lowest limit. In `IF(E2>=120,"C",IF(E2>=180,…` a student with 253 gets a C, because 253 is at least 120. The first yes wins, and Excel doesn't look any further.
:::

### Try it: grades for four students
@sheet Grades A1:C5
{"rows":[["Name","Total","Grade"],["Asha",253],["Chetan",197],["Esha",118],["Farhan",141]],"q":"A from 240, B from 180, C from 120, otherwise Fail. Write the formula in C2, and then the same for the other rows.","do":{"C2":"=IF(B2>=240,\"A\",IF(B2>=180,\"B\",IF(B2>=120,\"C\",\"Fail\")))","C3":"=IF(B3>=240,\"A\",IF(B3>=180,\"B\",IF(B3>=120,\"C\",\"Fail\")))","C4":"=IF(B4>=240,\"A\",IF(B4>=180,\"B\",IF(B4>=120,\"C\",\"Fail\")))","C5":"=IF(B5>=240,\"A\",IF(B5>=180,\"B\",IF(B5>=120,\"C\",\"Fail\")))"},"hints":{"C2":"Highest limit first. Behind each no comes a new IF. Three brackets at the end. IFS is right as well.","C3":"The same with B3.","C4":"The same with B4.","C5":"The same with B5."}}
Now give Esha 120, exactly on the edge. Is she a C now? She should be.
@end

## Two conditions: AND, OR
Sometimes one question isn't enough.

- `AND(…, …)` is yes only if **all** of them are yes.
- `OR(…, …)` is yes if **at least one** is yes.
- `NOT(…)` turns yes into no.

@art compare
{"left":{"title":"AND","sub":"Strict","points":["Ticket and ID card","One is missing: you stay outside"]},"right":{"title":"OR","sub":"Easy-going","points":["Cash or UPI","One of them is enough"]}}
AND makes the door smaller. OR makes it wider.
@end

In everyday speech we're careless with these two words, and that's where the mistakes come from. "Give a discount to students *and* senior citizens." Do you mean people who are both, a student of 70? No. You mean everyone who is *one of the two*. So in Excel that sentence needs `OR`. Before you write AND or OR, think of one real person and ask: should this one get it?

A pass in *every* subject, at least 35 in each? Harsh has 28, 30 and 35.

```excel Marks
=IF(AND(B9>=35,C9>=35,D9>=35),"Pass","Fail")
>> Fail
```

Who needs extra lessons, because at least one mark is below 35?

```excel Marks
=IF(OR(B6<35,C6<35,D6<35),"Extra lessons","Fine")
>> Extra lessons
```

Look at Esha in row 6. She has 31 in Hindi, so one yes was enough.

How do the pieces fit together? `OR(…)` stands in the first place of IF, exactly where the question belongs. OR asks its three small questions, makes one single TRUE or FALSE out of them, and hands it to IF. IF never learns that there were three.

## Hide an ugly error
`IFERROR(formula, what to show instead)` catches every error code.

```excel Bill
=IFERROR(B2/E9,"No quantity yet")
>> No quantity yet
```

Use it with care. An error is a warning light in the car. Put tape over it only if you know why it's on.

What does that mean in practice? Say you wrap IFERROR around everything, so that the sheet looks clean. Next month somebody deletes a column. All your formulas break, and all of them politely show "No quantity yet". Nobody notices for weeks. So use it only for an error that you *expect* and can explain, such as a cell that isn't filled in yet.

## Practice

::: quiz
? What does `=IF(7>9,"Yes","No")` show?
- Yes
+ No
- FALSE
- 7
= 7 isn't more than 9, so the second answer comes.
? You need 35 to pass. Which question is right?
- `B2>35`
+ `B2>=35`
- `B2=35`
- `B2<35`
= With 35 exactly you have passed. `>` would let that student fail.
? In `=IF(B2>=100,"A",IF(B2>=200,"B","C"))`, what does 250 get?
+ A
- B
- C
- An error
= 250 is at least 100, so the first yes wins. The highest limit has to come first.
? Free delivery for orders of 500 or more *and* for all members. Which word do you need?
- AND
+ OR
- NOT
- Neither
= One of the two is enough. Think of a member who orders for 100: they should get it.
? The formula `=IF(B2>50,Pass,Fail)` shows `#NAME?`. Why?
- 50 needs quotes
+ The words need quotes
- IF needs four parts
- B2 is empty
= Without quotes Excel looks for something that is *called* Pass.
? Harsh has 28, 30 and 35. What does `AND` say to "at least 35 in every subject"?
- TRUE
+ FALSE
- 35
- 1
! Marks =AND(B9>=35,C9>=35,D9>=35)
= One no is enough to make AND say no.
? A bag costs 480. From 300 rupees there's 10% off. What does IF work out?
# 432
! Bill =IF(D2>=300,D2*(1-10%),D2)
= 480 is more than 300, so 480 times 90%.
:::

@file tasks

If you'd like to practise with a whole school, take [school.xlsx](/notes/excel/school.xlsx): 240 students, five subjects. Who has failed in two subjects or more?
::: ask What does =IF(5>5,"Yes","No") show?
No. 5 isn't more than 5. With `>=` it would be Yes.
:::
::: ask You want "Bonus" for people who sold more than 1000 and were never late. AND or OR?
AND, because both must be true.
:::
::: ask Interview: what is the difference between nested IF and IFS?
Both check several conditions in order and stop at the first true one. Nested IF puts one IF inside the other and works in every version. IFS lists the conditions in one function, is easier to read, and needs Excel 2019 or newer. IFS has no "otherwise", so you add TRUE as the last condition.
:::
::: try Give free delivery from 250 rupees: next to each total of the bill, show Free or 40.
In E2 write `=IF(D2>=250,"Free",40)` and pull it down. Atta, rice and dal say Free, because they cost 480, 325 and 280. Tea and soap say 40.
:::

### A "stupid" question: why do words need quotation marks?
So that Excel knows it's a *word* and not a name. Without them it looks for something called Pass, finds nothing, and says `#NAME?`. Numbers go without.

### Another one: how many IFs may I put into each other?
Excel allows 64. Your brain allows about three. If you need more, there's nearly always a better way: `IFS`, or a small table with the limits and a lookup. You'll meet that in the chapter on XLOOKUP. A formula that nobody can read is a problem that's waiting for a bad day.

::: remember
**IF(question, if yes, if no).** Words in quotes. Highest limit first. Test the number on the edge.
:::
