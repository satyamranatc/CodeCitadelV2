# Counting and Adding Up
> Turning many rows into one useful number with COUNT, SUM, AVG, MIN and MAX, and knowing what that number hides.
part: Answers from numbers
---
## The boss wants one number
Nobody in a meeting says, "Read me all twenty sales." They say, "How much did we earn?" Many rows go in, and one number comes out.

@art squeeze
{"many":["₹40","₹60","₹40","₹50","₹20","₹60","₹80","₹60","₹40","₹160","₹50","₹90","₹80","₹40","₹80","₹20","₹30","₹30","₹80","₹80"],"how":"SUM squeezes them","one":"₹1190"}
Twenty bills, one answer. Like twenty oranges and one glass of juice.
@end

```run
SELECT SUM(quantity * price) AS money
FROM sales;
```

That's **₹1,190**. You just answered the most important question in any business.

## Five little helpers
```run
SELECT COUNT(*)              AS bills,
       SUM(quantity * price) AS money,
       AVG(quantity * price) AS average_bill,
       MIN(quantity * price) AS smallest,
       MAX(quantity * price) AS biggest
FROM sales;
```

| Write | It answers |
|---|---|
| `COUNT(*)` | How many rows? |
| `SUM(x)` | What's the total? |
| `AVG(x)` | What's the average? |
| `MIN(x)` | What's the smallest? |
| `MAX(x)` | What's the biggest? |

`MIN` and `MAX` work on dates as well. The first and last day in our data:

```run
SELECT MIN(sold_on) AS first_day, MAX(sold_on) AS last_day
FROM sales;
```

Run this one on every new dataset. It tells you which days you're really looking at.

## Filter first, then count
WHERE works before the counting. So this is the money from cold coffee only:

```run
SELECT SUM(quantity * price) AS cold_coffee_money
FROM sales
WHERE item = 'Cold Coffee';
```

First the guard keeps the cold coffees. Then SUM adds up whoever got in.

## Three ways to count
These look alike and mean different things. Interviewers love them.

```run
SELECT COUNT(*)                 AS all_sales,
       COUNT(customer)          AS sales_with_a_name,
       COUNT(DISTINCT customer) AS different_customers
FROM sales;
```

- `COUNT(*)` counts rows. Twenty sales.
- `COUNT(customer)` counts rows where the name is filled in. Two are NULL, so eighteen.
- `COUNT(DISTINCT customer)` counts each person once. Seven people.

::: class
A café counts 20 visits today. That doesn't mean 20 people. Asha came four times! "How many visits" and "how many people" are two different questions.
:::

## Averages skip the empty cells
```run
SELECT AVG(rating)   AS average_rating,
       COUNT(rating) AS people_who_rated,
       COUNT(*)      AS all_sales
FROM sales;
```

The average is made from 16 ratings, not 20. That's fair, because silence isn't zero stars. But **say it** in your report: "4.1 stars, from the 16 sales that were rated."

## An average can fool you
Our average bill is ₹59.50. Nobody paid ₹59.50! The bills go from ₹20 to ₹160, and that one big bill pulls the average up a little.

::: class
Nine friends with ₹100 each are sitting in a café. A billionaire walks in. Now the "average" person there is a crorepati. Has anybody become richer?
:::

So never send an average alone. Send the smallest and the biggest with it. In the statistics chapter you'll meet the *median*, which isn't so easily fooled.

Too many digits? `ROUND(x, 1)` keeps one after the point:

```run
SELECT ROUND(AVG(rating), 1) AS stars
FROM sales;
```

## Practice
::: try How many samosas have been sold in total?
```run
SELECT SUM(quantity) AS samosas
FROM sales
WHERE item = 'Samosa';
```
SUM, not COUNT. COUNT would tell you 3, the number of bills. But people buy more than one samosa, as they should.
:::
::: try What was the total money in February?
```run
SELECT SUM(quantity * price) AS february
FROM sales
WHERE sold_on BETWEEN '2026-02-01' AND '2026-02-28';
```
:::
::: try On how many different days did we sell something?
```run
SELECT COUNT(DISTINCT sold_on) AS days FROM sales;
```
:::
::: ask The average rating is 4.1. The owner says, "So all our customers are happy!" What do you reply?
Two things. Four sales have no rating, and people who are upset often just leave. And an average hides the one who gave 2 stars. Show how many gave each number of stars. That's the next chapter.
:::

### A "stupid" question: why is COUNT(*) not the same as COUNT(phone)?
`COUNT(*)` counts people in the room. `COUNT(phone)` counts people who gave you a number. Somebody without a phone is still in the room.

