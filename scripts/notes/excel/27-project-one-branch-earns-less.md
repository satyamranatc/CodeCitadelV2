# Project: The Busiest Branch Earns the Least
part: Finish
> A real analysis from the raw file to the answer for the boss. Everything you have learned, in the right order.
---
## The story
A stationery shop has three branches in Indore. The owner calls you:

"Vijay Nagar is always full. They make far more orders than the others. But at the end of the quarter, the least money is left there. Why? And what should I do?"

You get one file: [shop-project.xlsx](/notes/excel/shop-project.xlsx). 306 rows, one for each order from April to June 2026. Download it and work along. The shop and all its numbers are made up, but the problem is a very real one.

::: class
You're the doctor now. The patient says "I'm tired". You don't write a prescription at once. You ask, you measure, you compare, and only then you say what it is.
:::

## Step 1: look, and touch nothing
@art shot
{"shot":"project-raw","alt":"The raw orders with order number, date, branch, item, category, quantity, price, discount and cost. Branch names are spelled differently, and order 1016 is there twice.","marks":[[147,277,"Dates look like 46113. They only lost their format."],[147,430,"vijay nagar in small letters."],[147,456,"Rajwara instead of Rajwada."],[75,674,"Order 1016 is there twice."]]}
Before the first click, go through the columns one by one. What does it mean? What looks strange?
@end

| Column | Meaning |
|---|---|
| Order | number of the order |
| Branch | the branch, spelled in many ways |
| Qty, Price | how many, and the normal price of one |
| Discount | 0.2 means 20% off |
| Cost | what one piece costs *us* |

Write the question on top of your page: **Why does Vijay Nagar keep less, although it has more orders?**

## Step 2: clean
Copy the sheet first, and call the copy `Clean`.

**Doubles.** Data, Remove Duplicates, all columns. Six rows go, and 300 stay. An order number is unique, so six doubles are really doubles.

**Dates.** Select the column, format Short Date.

**Branch names.** `palasia `, `Palasiya`, `Rajwara`, `vijay nagar`, `Vijaynagar`. Eight different spellings for three places, and that's without counting capitals. Three ways lead to the goal:

- Find and Replace, one spelling after the other. It's simple, and right for a one-time job.
- A small list with two columns, wrong and right, and an XLOOKUP. It's best if the file comes every month.
- A formula that looks only at the first three letters. It works here because Pal, Raj and Vij are always right.

In a new column `Clean branch`, for row 2:

`=IF(LEFT(TRIM(C2),3)="Pal","Palasia",IF(LEFT(TRIM(C2),3)="Raj","Rajwada","Vijay Nagar"))`

::: mistake
Trusting the word "otherwise". This formula calls everything Vijay Nagar that isn't Pal or Raj, also an empty cell or a fourth branch. So check it once with a filter: which spellings became Vijay Nagar?
:::

## Step 3: add what is missing
The file doesn't say what was paid, and not what was earned. Two new columns:

- `Paid` = quantity × price × what's left after the discount: `=F2*G2*(1-H2)`
- `Profit` = paid minus quantity × cost: `=K2-F2*I2`

@art shot
{"shot":"project-clean","alt":"The list now has the columns Clean branch, Paid and Profit on the right.","marks":[[832,225,"One spelling for each branch."],[904,225,"What the customer really paid."],[991,225,"What is left for us after the cost of the goods."]]}
In Excel these are the columns J, K and L. The first order: 6 geometry boxes at 150 with 30% off, so 630 paid and 42 earned.
@end

Now make it a table with Ctrl T, and call it `Orders`. In the formulas below, the columns are written by their names.

**Count before you go on.** 300 rows. And the first totals:

```excel Orders
=SUM(Orders[Paid])
>> 125781
```

```excel Orders
=SUM(Orders[Profit])
>> 31382
```

## Step 4: is it even true?
The owner said two things. Check both. People often feel things that aren't in the numbers.

```excel Orders
=COUNTIFS(Orders[Branch],"Vijay Nagar")
>> 138
```

| Branch | Orders | Paid | Profit | Of 100 rupees, we keep |
|---|---|---|---|---|
| Palasia | 79 | 39,178 | 12,412 | 31.7 |
| Rajwada | 83 | 45,074 | 13,314 | 29.5 |
| Vijay Nagar | 138 | 41,529 | 5,656 | 13.6 |

True, both of it. Vijay Nagar has the most orders and the least profit. The last column is the **margin**: profit divided by paid. It's less than half of the others.

```excel Orders
=ROUND(SUMIFS(Orders[Profit],Orders[Branch],"Vijay Nagar")/SUMIFS(Orders[Paid],Orders[Branch],"Vijay Nagar"),3)
>> 0.136
```

## Step 5: look for the reason
Why could a margin be low? Write down all suspects *before* you look. Then you don't fall in love with the first one.

@art flow
{"items":[["They sell other things","Maybe cheap items with little profit"],["They sell in small amounts","Maybe only one piece at a time"],["The goods cost them more","Maybe another supplier"],["They give bigger discounts","Maybe too generous"]],"plain":true}
Four suspects. Now each one gets a PivotTable, and we see who has an alibi.
@end

**Other things?** Vijay Nagar does sell a few more notebooks and a few fewer bags. So test it: what would each branch keep at *full* price, without any discount? Palasia 33.8%, Rajwada 33.3%, Vijay Nagar 34.5%. Its goods are even slightly better. No.

**Small amounts?** The average quantity per order is 3.4 in Palasia, 3.7 in Rajwada and 3.3 in Vijay Nagar. Too close to explain so much. No.

**Cost?** The same item has the same cost in each branch. No.

**Discounts?**

```excel Orders
=ROUND(AVERAGEIFS(Orders[Discount],Orders[Branch],"Vijay Nagar"),3)
>> 0.244
```

@art bars
{"items":[["Palasia",4.0,"4.0%"],["Rajwada",4.6,"4.6%"],["Vijay Nagar",24.4,"24.4%"]]}
The average discount per order. There it is.
@end

One more look, to be sure. Which orders have more than 10% off?

```excel Orders
=COUNTIFS(Orders[Discount],">0.1")
>> 138
```

138, and Vijay Nagar has 138 orders. So **every single order there got 20% or more**, and not one order in the other branches did.

## Step 6: why does a discount hurt so much?
This is the part that surprises most owners. A discount of 25% doesn't take 25% of the profit. It takes far more.

@art bars
{"items":[["No discount",260,"260 rupees profit"],["10% off",170,"170 rupees"],["20% off",80,"80 rupees"],["25% off",35,"35 rupees"],["30% off",0,"10 rupees loss"]]}
A school bag for 900 rupees that costs us 640. The customer saves a third, and our profit is gone.
@end

The discount comes entirely out of *our* part. The factory still wants its 640. With 30% off, each school bag brings a loss:

```excel Orders
=COUNTIFS(Orders[Profit],"<0")
>> 2
```

Two orders really lost money. Both were school bags at 30% off, both in Vijay Nagar.

## Step 7: what if?
What would have happened with a limit of 10%? For each order in Vijay Nagar we take the smaller of the real discount and 10%, and calculate the profit again.

In a new column `If 10%`: `=F2*G2*(1-MIN(H2,10%))-F2*I2`. Added up for Vijay Nagar: **13,384** instead of 5,656 rupees.

Now be honest. Some customers came *because* of the discount. With 10%, a few would stay away. So how many may we lose? The new profit per order is 13,384 divided by 138, about 97 rupees. For the old 5,656 we'd need only about 59 such orders.

**Even if more than half of the orders stayed away, the branch would earn as much as today.**

That's a sentence an owner remembers. It assumes that the orders that stay are like the average ones. Say that too.

## Step 8: tell it
Nobody wants to hear about your formulas. Four parts, one page:

@art flow
{"items":[["The answer first","Vijay Nagar earns least because every order gets 20 to 30% off"],["The proof","Margin 13.6% there, about 30% in the other two"],["The advice","At most 10%, and never on school bags without asking"],["What we don't know","How many customers come only for the discount. Try it for four weeks"]]}
Answer, proof, advice, doubt. In this order. The boss may stop listening after the first line, and still knows everything.
@end

And the picture for it, from the dashboard chapter:

@art shot
{"shot":"dashboard","alt":"The finished dashboard with the chart Vijay Nagar sells well but keeps the least."}
One page. The orange columns tell the story.
@end

### A "stupid" question: how can the fullest shop earn the least?
Because "full" counts people, and "earning" counts what's left over. Many small sales with large discounts keep everybody busy. *Bheed aur kamaai alag cheezein hain.*

## Check yourself
::: ask Why did we count the orders with more than 10% discount, although we already had the averages?
An average can hide things. Perhaps only a few orders had huge discounts. The count shows that it was every order, so it's a rule of the branch and not an accident.
:::
::: ask The owner says: "Then simply forbid all discounts." What do you answer?
The data doesn't show how many customers would leave. A limit of 10% for four weeks is a small test. Afterwards you compare orders and profit, and then you know.
:::
::: ask Interview: tell me about a data analysis you did.
Use this order: the question, the data and its problems, how you cleaned it, what you checked, what you found, what you advised, and what stayed open. Two minutes. Say one number that surprised you.
:::
::: ask Interview: what is the difference between margin and markup?
Margin is profit divided by the selling price. Markup is profit divided by the cost. A bag that costs 640 and is sold for 900 has a margin of 28.9% and a markup of 40.6%.
:::
::: try Answer a new question on your own: did the sales go up or down from April to June?
Month in Rows, Paid in Values. April 45,578.50, May 41,331.50, June 38,871. It goes down every month. Now look for suspects, and check them one by one.
:::

::: remember
Question, clean, count, check, suspects, proof, advice. And always say what you **don't** know.
:::
