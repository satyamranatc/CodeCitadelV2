# Ranks and Running Totals
> Window functions, made friendly: ranking, top item in each group, running totals, and comparing a row with the one before it.
part: Think like an analyst
---
At the end of a race everybody still stands on the field. Nobody was melted into an average. But now each one has a number on the chest: first, second, third. Window functions do this: everyone stays, and everyone *knows something about the group*.

## The problem with GROUP BY
GROUP BY is like squeezing oranges. You get the juice, but the oranges are gone. What if you want to keep every row **and** see the total next to it?

```run
SELECT item, customer, quantity * price AS bill,
       SUM(quantity * price) OVER (PARTITION BY item) AS item_total
FROM sales
WHERE item IN ('Cookie', 'Poha')
ORDER BY item, id;
```

All four rows are still here, and each one carries the total of its item.

@art grids
{"items":[{"name":"GROUP BY","head":["item","money"],"rows":[["Cookie","100"],["Poha","90"]],"tone":[0,1]},{"name":"OVER","head":["item","bill","total"],"rows":[["Cookie","50","100"],["Cookie","50","100"],["Poha","60","90"],["Poha","30","90"]],"tone":[0,0,1,1]}],"arrows":["and with"]}
GROUP BY gives one row for each group. OVER writes the group's answer beside every row in it.
@end

The magic word is `OVER`. It's called a **window function**: each row looks through a window at some other rows, and writes down what it sees.

- `PARTITION BY item` means "look only at rows with the same item as me"
- `OVER ()` with nothing inside means "look at everybody"

## Who is first, second, third?
Let's rank the customers. First a bowl with totals, then the rank:

```run
WITH totals AS (
  SELECT customer, SUM(quantity * price) AS spent
  FROM sales
  WHERE customer IS NOT NULL
  GROUP BY customer
)
SELECT customer, spent,
       ROW_NUMBER() OVER (ORDER BY spent DESC, customer) AS row_no,
       RANK()       OVER (ORDER BY spent DESC)           AS rank_no,
       DENSE_RANK() OVER (ORDER BY spent DESC)           AS dense_no
FROM totals
ORDER BY spent DESC, customer;
```

Asha and Neha have spent the same. See how each one handles the tie:

| Write | On a tie | Use it for |
|---|---|---|
| `ROW_NUMBER()` | No ties ever: 1, 2, 3 | Picking exactly one row |
| `RANK()` | Same number, then a gap: 1, 1, 3 | Sports results |
| `DENSE_RANK()` | Same number, no gap: 1, 1, 2 | "The second highest price" |

## The best in each group
This is perhaps the most asked question in analyst interviews: *the top item **in each** month*. LIMIT can't do it, because LIMIT cuts the whole list once. So:

1. Total for each month and item.
2. Rank the items **inside** each month.
3. Keep rank 1.

```run
WITH totals AS (
  SELECT DATE_FORMAT(sold_on, '%Y-%m') AS month, item,
         SUM(quantity * price) AS money
  FROM sales
  GROUP BY month, item
),
ranked AS (
  SELECT month, item, money,
         RANK() OVER (PARTITION BY month ORDER BY money DESC) AS place
  FROM totals
)
SELECT month, item, money
FROM ranked
WHERE place = 1
ORDER BY month;
```

Three sentences in plain words, three blocks in SQL. You'll use this pattern for years.

::: mistake
Writing `WHERE RANK() OVER (...) = 1`. Windows are worked out **after** WHERE, so SQL refuses. Put the rank in a WITH block first, then filter it, as we did.
:::

## The running total
Think of the cash box on the counter. After each sale, how much is in it?

@art till
Each row adds itself to everything above it. The box never forgets.
@end

Add `ORDER BY` inside OVER, and the sum grows row by row:

```run
SELECT id, sold_on, quantity * price AS bill,
       SUM(quantity * price) OVER (ORDER BY id) AS money_so_far
FROM sales
WHERE id <= 6
ORDER BY id;
```

"Sales so far this year" in every office report is exactly this.

## Look at the row before
`LAG` fetches a value from the previous row, and `LEAD` from the next one. How many days did Asha wait between visits?

```run
SELECT sold_on,
       LAG(sold_on) OVER (ORDER BY sold_on) AS visit_before,
       DATEDIFF(sold_on, LAG(sold_on) OVER (ORDER BY sold_on)) AS days_between
FROM sales
WHERE customer = 'Asha'
ORDER BY sold_on;
```

The first row has nobody before it, so it's NULL. Her gaps are growing: 13 days, then 22, then 34. The owner should say hello to her this week!

## Smooth the bumps
Daily numbers jump up and down. A **moving average** takes the last few rows together, so you can see the direction:

```run
WITH days AS (
  SELECT sold_on, SUM(quantity * price) AS money
  FROM sales
  WHERE sold_on >= '2026-03-01'
  GROUP BY sold_on
)
SELECT sold_on, money,
       ROUND(AVG(money) OVER (ORDER BY sold_on
             ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 1) AS last_three
FROM days
ORDER BY sold_on;
```

`ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` is long, but read it slowly: the two rows before me, and me.

### A "stupid" question: two people have the same marks. Who is second?
It depends on whom you ask, that's why there are three functions. `RANK` says 1, 1, 3. `DENSE_RANK` says 1, 1, 2. `ROW_NUMBER` says 1, 2, and it tosses a coin unless you tell it how to decide.

::: remember
Read any window function like this: **do this sum, OVER these rows, in this order.**
:::

## Practice
::: try Show the menu with each item's price rank inside its own category.
```run
SELECT category, name, price,
       RANK() OVER (PARTITION BY category ORDER BY price DESC) AS place
FROM items
ORDER BY category, place;
```
:::
::: try Find the second most expensive item.
```run
WITH ranked AS (
  SELECT name, price, DENSE_RANK() OVER (ORDER BY price DESC) AS place
  FROM items
)
SELECT name, price FROM ranked WHERE place = 2;
```
Every interviewer knows this one. DENSE_RANK is safe even when two items share the highest price.
:::
::: try Show each customer's very first order: the date and the item.
```run
WITH numbered AS (
  SELECT customer, sold_on, item,
         ROW_NUMBER() OVER (PARTITION BY customer ORDER BY sold_on, id) AS visit_no
  FROM sales
  WHERE customer IS NOT NULL
)
SELECT customer, sold_on, item
FROM numbered
WHERE visit_no = 1
ORDER BY sold_on, customer;
```
Cold coffee brought in two new people. First orders tell you what attracts newcomers.
:::
