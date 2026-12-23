# Conditional Formatting: Colours That Think
part: Lists and lookups
> Let the important cells light up by themselves, and let the colours change when the numbers do.
---
## Where should I look?
Sixty amounts in a column. Which ones are big? You read all sixty. Or you let Excel paint every amount above 1000 green. Then you see it before you've read a single number.

And when an amount changes tomorrow, the colour changes too. That's the difference to painting by hand.

::: class
A teacher goes through a pile of papers and puts a red mark on every one below 35. **Conditional formatting** is that teacher, only that they check the whole pile again every time a mark changes.
:::

## Your first rule
Select the amounts, without the heading: G2 to G61. On the Home tab, open **Conditional Formatting**.

@art shot
{"shot":"cf-menu","alt":"Conditional Formatting is open, with Highlight Cell Rules, Top/Bottom Rules, Data Bars, Colour Scales, Icon Sets, New Rule and Manage Rules.","marks":[[1172,98,"In a narrow window it hides behind the three dots of the Home tab. In a wide one you see it straight away."],[1200,387,"Conditional Formatting."],[885,436,"Highlight Cell Rules: more than, less than, between, equal to, text, doubles."],[819,524,"Data Bars, colours and icons for whole columns."],[852,735,"Manage Rules, to change or delete one later."]]}
Six families. The first one is the one you need most.
@end

Choose **Highlight Cell Rules**, then **Greater Than**. On the web, a pane opens on the right. In desktop Excel it's a small box with the same two questions: *which value?* and *which colour?*

@art shot
{"shot":"cf-rule","alt":"The rule pane: cell value, greater than, 1000, and a green style.","marks":[[1030,427,"Cell value, Greater than."],[1006,458,"The limit. Here 1000."],[1057,550,"The look. Green letters on pale green."],[1104,733,"Done."]]}
The rule in words: if the value of the cell is greater than 1000, paint it green.
@end

@art shot
{"shot":"cf-done","alt":"The amounts 1680, 1260, 1440, 1920 and 1620 are green. All others are plain."}
Now your eye goes to the right place by itself.
@end

## A tour of the others
@art family
{"items":[["Top/Bottom","The 10 best, the 10% worst","Changes with the data","Top 10 items"],["Data Bars","A small bar in each cell","Length shows the size","Best for amounts"],["Colour Scales","From pale to dark","Like a weather map","Best for tables of numbers"],["Icon Sets","Arrows or traffic lights","Up, flat, down","Best for changes"],["Duplicate Values","Everything that appears twice","Finds doubles in seconds","Roll numbers, phones"]]}
One of these per column is enough. Two of them together already fight with each other.
@end

**Duplicate Values** is under Highlight Cell Rules. Use it before you delete doubles. Then you see what will go.

## Paint the whole row
More useful than one green cell is often a green *row*. For that you write the rule as a formula. The formula must answer TRUE or FALSE, and TRUE means paint.

1. Select **all** the data, from A2 to G61.
2. Conditional Formatting, **New Rule**, and choose the kind with a formula.
3. Write `=$G2>1000`.
4. Choose a colour.

@art cellgrid
{"bar":"=$G2>1000","rows":[["Date","Area","Item","Amount"],["07-01","Rajwada","Toothpaste","190"],["12-01","Vijay Nagar","Atta","1680"],["14-01","Vijay Nagar","Dal","1260"],["16-01","Palasia","Atta","960"]],"soft":["A3:D4"]}
A shortened picture of the list. Every cell in the row asks the same question, about column G, and all of them get the same answer.
@end

Why `$G2`, with one nail? Every cell of the row has to look at column G, so the column is nailed. But each row has to look at its own amount, so the row is free. It's the mixed reference from the chapter on the dollar sign.

More rules people really use:

| It should light up when | The formula |
|---|---|
| the row belongs to Palasia | `=$B2="Palasia"` |
| the due date has passed | `=AND($D2<TODAY(),$E2<>"Paid")` |
| the cell is empty | `=ISBLANK($C2)` |
| it's a weekend | `=WEEKDAY($A2,2)>5` |
| it's the biggest | `=$G2=MAX($G$2:$G$61)` |

::: mistake
Writing the rule for the wrong first row. If your selection starts in row 2, the formula has to talk about row 2. With `=$G1>1000`, every colour sits one row too low, and at first sight nobody notices.
:::

## Less is more
@art compare
{"left":{"title":"Christmas tree","sub":"Everything shines","points":["Seven colours","Bars, icons and scales together","Nobody knows where to look"]},"right":{"title":"Traffic light","sub":"One thing shines","points":["One or two colours","Only what needs action","You see it in a second"]}}
If everything is important, nothing is.
@end

Some people can't tell red and green apart. About one man in twelve has trouble with it. So don't let the colour say it alone. Put a word beside it, such as Late or Paid.

## When it gets slow or strange
Copying cells copies their rules. After a year, a file can have two hundred of them. Open **Manage Rules**, look at them for the whole sheet, and delete what you don't know any more. The rule at the top wins if two of them want the same cell.

## Practice
::: ask You select A2:G61 and write =G2>1000 without the $. What happens?
Only for column A does the rule look at G. For column B it looks at H, for C at I, and so on. So only the dates are painted, not the row.
:::
::: ask How do you find double phone numbers in one minute?
Select the column, Conditional Formatting, Highlight Cell Rules, Duplicate Values.
:::
::: ask Interview: how do you highlight a whole row based on one column?
Select all the data, make a new rule with a formula, and nail only the column, for example =$G2>1000. The row number is that of the first selected row.
:::
::: try On the sheet Marks, paint every mark below 35 red, and then every row of a student who has failed.
Select B2:D11, Less Than, 35, red. For the row, select A2:F11 and use the formula `=$F2="Fail"`. Esha and Harsh light up. If you haven't built the Result column yet, use `=SUM($B2:$D2)<120`.
:::

### A "stupid" question: if colour helps, why not colour everything?
Because then nothing stands out any more. If everyone at the party is shouting, you hear nobody. One rule, one colour, one question.

::: remember
The rule is a yes-or-no question. **$G2**: nail the column, leave the row free. One colour, one message.
:::
