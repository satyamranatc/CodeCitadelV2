# A Little Statistics
> Average, median, spread, strange values and relationships, explained with bills and biscuits. The first step towards data science.
part: Think like an analyst
---
## Don't worry about the word
"Statistics" scares people. It shouldn't. It's a set of small tools for describing many numbers with a few. You already know three: total, average and count.

Data science is built on these ideas. Let's meet the rest, gently, with the café's twenty bills.

## The middle one: median
The average can be pulled by one big value. The **median** can't. Put all the bills in a line, small to big, and take the one in the middle.

@art ruler
{"values":[20,20,30,30,40,40,40,40,50,50,60,60,60,80,80,80,80,80,90,160],"marks":[["Median",55],["Average",59.5]],"to":160}
Each dot is a bill. That lonely dot far on the right pulls the average towards itself. The median stays calm.
@end

MySQL has no MEDIAN button, so we do it the way you would by hand. Number the bills, then take the middle:

```run
WITH lined_up AS (
  SELECT quantity * price AS bill,
         ROW_NUMBER() OVER (ORDER BY quantity * price) AS place,
         COUNT(*)     OVER ()                          AS total
  FROM sales
)
SELECT AVG(bill) AS median
FROM lined_up
WHERE place IN (FLOOR((total + 1) / 2), CEIL((total + 1) / 2));
```

Twenty bills have two in the middle, numbers 10 and 11. We take the average of those two. With 21 bills, both formulas point to number 11.

### A "stupid" question: why doesn't MySQL simply have a MEDIAN function?
For an average, the database needs only a sum and a count. For the middle one, everybody must first stand in line, and that's a lot of work with crores of rows. So it makes you say it yourself.

::: remember
For salaries, house prices and bills, ask for the **median**. A few very big numbers spoil the average.
:::

## How spread out? Standard deviation
Two cafés both have an average bill of ₹60. In the first, everyone pays between 55 and 65. In the second, some pay 5 and some pay 300. Same average, totally different shops.

**Standard deviation** tells you how far the values usually sit from the average. Small means everyone is alike. Big means all over the place.

```run
SELECT category,
       ROUND(AVG(quantity * price), 1)        AS average_bill,
       ROUND(STDDEV_POP(quantity * price), 1) AS spread
FROM sales
GROUP BY category;
```

A snack bill is usually about ₹19 away from its average. A drink bill is about ₹36 away, so it's harder to guess.

::: class
Two friends both reach college at 9:00 on average. One always comes between 8:55 and 9:05. The other comes at 8:00 or at 10:00. Who would you travel with? The average can't tell you. The spread can.
:::

There are two versions. `STDDEV_POP` is for when you have **all** the data. `STDDEV_SAMP` is for when you have only a part of it and want to guess about the rest.

## Make a shape: the histogram
Put the bills into boxes of ₹40 and count each box. Dividing, rounding down, and multiplying back does the trick:

```run
SELECT FLOOR(quantity * price / 40) * 40 AS from_rs,
       COUNT(*)                          AS bills,
       REPEAT('#', COUNT(*))             AS picture
FROM sales
GROUP BY from_rs
ORDER BY from_rs;
```

A little chart made with text! Box 40 holds bills from 40 to 79. Most bills live in the two middle boxes, and one stands far away. Notice that box 120 is missing, because nothing fell into it. SQL never shows an empty box by itself.

## The strange one: outliers
A value far away from the others is an **outlier**. A common rule: more than two standard deviations from the average.

```run
WITH facts AS (
  SELECT AVG(quantity * price)        AS avg_bill,
         STDDEV_POP(quantity * price) AS spread
  FROM sales
)
SELECT s.id, s.customer, s.item, s.quantity * s.price AS bill
FROM sales s
CROSS JOIN facts f
WHERE ABS(s.quantity * s.price - f.avg_bill) > 2 * f.spread;
```

`ABS` removes the minus sign, so it catches values that are far too small as well.

Found one. Now what? **Don't delete it just because it's strange.** Ask why it's there:

- A typing mistake, like 1600 instead of 160? Fix it.
- Real, like two cold coffees on Valentine's Day? Keep it. It may be the most interesting row you have.

## Do two things move together?
When one goes up, does the other go up too? **Correlation** answers with a number between -1 and 1:

| Number | Meaning |
|---|---|
| Near 1 | They go up together, like height and shoe size |
| Near 0 | No straight-line connection |
| Near -1 | One goes up while the other comes down |

Do people buy fewer pieces when the thing is expensive?

```run
SELECT ROUND(
         (AVG(price * quantity) - AVG(price) * AVG(quantity))
         / (STDDEV_POP(price) * STDDEV_POP(quantity)), 2) AS correlation
FROM sales;
```

About -0.41. So there's a mild "yes": costlier things are bought in smaller numbers. With only twenty sales, treat it as a hint and not as proof.

::: mistake
"They move together, so one causes the other." Ice cream sales and swimming accidents both go up in May. Ice cream isn't dangerous. Summer causes both.
:::

You don't need to remember that formula. In Python it's one word, `corr()`. But now you know what's inside it.

## Why data scientists need SQL
Before any machine learning model can learn, somebody has to prepare the data: one row for each customer, with useful facts in the columns. Those facts are called **features**.

```run
SELECT c.id, c.age,
       COUNT(o.id)                                  AS orders_made,
       COALESCE(SUM(o.quantity * i.price), 0)       AS spent,
       COALESCE(ROUND(AVG(o.rating), 1), 'none')    AS avg_rating,
       CASE WHEN c.invited_by IS NULL THEN 0 ELSE 1 END AS was_invited
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
LEFT JOIN items  i ON i.id = o.item_id
GROUP BY c.id, c.age, c.invited_by
ORDER BY c.id;
```

A model could use a table like this to guess who'll come back next month. You made it with a LEFT JOIN, a GROUP BY and a CASE. Nothing here is new to you.

## Practice
::: try Show the smallest, average and biggest age of our customers, and the spread.
```run
SELECT MIN(age) AS youngest, ROUND(AVG(age), 1) AS average,
       MAX(age) AS oldest, ROUND(STDDEV_POP(age), 1) AS spread
FROM customers;
```
:::
::: try Draw a text chart of how many sales each rating got. Leave out the empty ones.
```run
SELECT rating, REPEAT('#', COUNT(*)) AS picture
FROM sales
WHERE rating IS NOT NULL
GROUP BY rating
ORDER BY rating DESC;
```
:::
::: ask Five friends earn 20, 22, 25, 28 and 500 thousand rupees. What's the average, and what's the median? Which one would you write in a report?
The average is 119 thousand, and nobody earns anything like it. The median is 25 thousand, which describes the group well. Write the median, and mention the 500 separately.
:::
