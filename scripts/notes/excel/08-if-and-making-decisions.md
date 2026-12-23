# IF: Let Excel Decide
part: Formulas
> Pass or fail, big or small, pay or wait. How a formula asks a question and gives two different answers.
---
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

@art shot
{"shot":"typing-if","alt":"The IF formula is being typed in F2, next to the total of 253.","marks":[[392,225,"The cell in the question: E2, the total of the three marks."],[815,276,"Question, comma, answer for yes, comma, answer for no."]]}
First add the marks in column E with SUM. Then the question can look at the total.
@end

@art shot
{"shot":"if-done","alt":"Column F shows Pass for eight students and Fail for Esha and Harsh."}
Pulled down to all ten. Esha has 118 and Harsh has 93, so they see Fail.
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

```excel Marks
=E6>=120
>> FALSE
```

::: mistake
Mixing up `>` and `>=`. "You need 120 to pass" means that 120 itself is a pass. With `E2>120`, the student with exactly 120 fails, and their parents will come to see you. Always test the number on the edge.
:::

## Words in quotes, numbers without
`"Pass"` has quotes because it's a word. A number has none. If you write `"120"` with quotes, Excel compares with a word and the answer is wrong.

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

Count the brackets at the end: three times IF, three times closed.

Newer versions have **IFS**, which reads like a list. It works in Excel 2019, 2021, Microsoft 365 and in the free Excel for the web.

```excel Marks
=IFS(E4>=240,"A",E4>=180,"B",E4>=120,"C",TRUE,"Fail")
>> B
```

The `TRUE` at the end means "in every other case".

::: mistake
Starting with the lowest limit. In `IF(E2>=120,"C",IF(E2>=180,…` a student with 253 gets a C, because 253 is at least 120. The first yes wins, and Excel doesn't look any further.
:::

## Two conditions: AND, OR
Sometimes one question isn't enough.

- `AND(…, …)` is yes only if **all** of them are yes.
- `OR(…, …)` is yes if **at least one** is yes.
- `NOT(…)` turns yes into no.

@art compare
{"left":{"title":"AND","sub":"Strict","points":["Ticket and ID card","One is missing: you stay outside"]},"right":{"title":"OR","sub":"Easy-going","points":["Cash or UPI","One of them is enough"]}}
AND makes the door smaller. OR makes it wider.
@end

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

## Hide an ugly error
`IFERROR(formula, what to show instead)` catches every error code.

```excel Bill
=IFERROR(B2/E9,"No quantity yet")
>> No quantity yet
```

Use it with care. An error is a warning light in the car. Put tape over it only if you know why it's on.

## Practice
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

::: remember
**IF(question, if yes, if no).** Words in quotes. Highest limit first. Test the number on the edge.
:::
