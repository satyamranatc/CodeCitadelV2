# Questions Inside Questions
> Using one answer inside the next question with subqueries, and writing long work as clear steps with WITH.
part: Think like an analyst
---
## First find this, then find that
"Which bills were bigger than average?" You can't answer in one breath. First you need the average. Then you compare.

You could run one query, read 59.5, and type it into the next. But tomorrow there'll be new sales and a new average. Let SQL carry the number for you. Put the small question in brackets:

```run
SELECT id, customer, quantity * price AS bill
FROM sales
WHERE quantity * price > (SELECT AVG(quantity * price) FROM sales)
ORDER BY bill DESC, id;
```

@art nest
{"layers":[["The big question","Which bills are above ___ ?"],["The small question, answered first","What is the average bill? 59.5"]]}
The inside is answered first. Its answer drops into the blank.
@end

The small one is called a **subquery**. A query inside a query, like a box inside a box.

## An answer that is a list
Sometimes the small question gives many values. Then use `IN`. People who have ever bought a cold coffee:

```run
SELECT name, area
FROM customers
WHERE id IN (SELECT customer_id FROM orders WHERE item_id = 3)
ORDER BY name;
```

And people who have **not** ordered at all? `NOT EXISTS` asks, "Is there no such row?"

```run
SELECT name
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);
```

::: mistake
Using `NOT IN` with a list that has a NULL in it. Two of our orders have no customer, so the list has an unknown person. SQL can't promise that Dev isn't that person, and you get an empty answer:
```run
SELECT name FROM customers
WHERE id NOT IN (SELECT customer_id FROM orders);
```
For "not", use `NOT EXISTS` or a LEFT JOIN. They don't have this problem.
:::

## A whole table from a small question
What does a *customer* spend on average? Not a bill. A person. First total each person, then take the average of those totals:

```run
SELECT ROUND(AVG(spent), 2) AS average_per_customer
FROM (
  SELECT customer, SUM(quantity * price) AS spent
  FROM sales
  WHERE customer IS NOT NULL
  GROUP BY customer
) totals;
```

It works, but you have to read it from the inside out. With three levels, your head starts to spin.

## WITH: cook it step by step
Here's the same thing, the friendly way:

```run
WITH totals AS (
  SELECT customer, SUM(quantity * price) AS spent
  FROM sales
  WHERE customer IS NOT NULL
  GROUP BY customer
)
SELECT ROUND(AVG(spent), 2) AS average_per_customer
FROM totals;
```

`WITH totals AS (...)` means: "Do this first, and call the result `totals`." After that, you use `totals` like any table. It's called a **CTE**, short for common table expression. Nobody uses the long name in daily talk.

::: class
A recipe says: "First make the chutney. Keep it aside. Now make the samosa. Serve with the chutney." A CTE is that small bowl kept aside, with a label on it.
:::

## Many steps, one after another
Who spends more than the average customer? Two bowls and a final plate:

```run
WITH totals AS (
  SELECT customer, SUM(quantity * price) AS spent
  FROM sales
  WHERE customer IS NOT NULL
  GROUP BY customer
),
average AS (
  SELECT AVG(spent) AS avg_spent FROM totals
)
SELECT t.customer, t.spent, ROUND(a.avg_spent) AS average
FROM totals t
CROSS JOIN average a
WHERE t.spent > a.avg_spent
ORDER BY t.spent DESC, t.customer;
```

One `WITH`, then a comma between the steps. `CROSS JOIN` puts every row of one table next to every row of the other. Here the second table has only one row, so it simply writes the average beside everybody.

### A "stupid" question: why can't I just run two queries and copy the number?
You can, and for trying things out it's fine. But tomorrow the average is different, and your copied number is old. A question inside the question always asks afresh.

::: remember
**Stuck on a hard question? Write the steps in plain words first.** Step 1: total per customer. Step 2: average of those. Step 3: keep those above it. Each sentence becomes one block in WITH.
:::

When something looks wrong, change the last part to `SELECT * FROM totals` and look into each bowl. That's how analysts find mistakes in long queries.

## Practice
::: try Which items cost more than the average item on the menu?
```run
SELECT name, price
FROM items
WHERE price > (SELECT AVG(price) FROM items)
ORDER BY price DESC;
```
:::
::: try What percentage of our total money comes from each category?
```run
SELECT category,
       SUM(quantity * price) AS money,
       ROUND(100 * SUM(quantity * price) / (SELECT SUM(quantity * price) FROM sales), 1) AS percent
FROM sales
GROUP BY category
ORDER BY money DESC;
```
Part, divided by the whole, times 100. Just like school.
:::
::: try Using WITH, find the month that earned the most.
```run
WITH months AS (
  SELECT DATE_FORMAT(sold_on, '%Y-%m') AS month, SUM(quantity * price) AS money
  FROM sales
  GROUP BY month
)
SELECT month, money
FROM months
WHERE money = (SELECT MAX(money) FROM months);
```
Why not ORDER BY and LIMIT 1? That works too, but if two months were equal it would hide one of them.
:::
