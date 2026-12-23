# One Answer for Each Group
> GROUP BY, the heart of every report: sales for each item, each day, each customer. And HAVING, to keep only some groups.
part: Answers from numbers
---
## The magic words "for each"
"How much did we earn?" gives one number. But the next question is always, "How much **for each** item?" Or each month. Or each city. Whenever you hear *each*, *per* or *by*, think `GROUP BY`.

Do it by hand first. Take all the paper bills. Put them in jars: one for UPI, one for Cash, one for Card. Then add up each jar.

@art jars
{"items":[["UPI",[40,40,50,60,60,40,80,40,80,30,80],"₹600"],["Cash",[60,20,90,20,30],"₹220"],["Card",[80,160,50,80],"₹370"]]}
Each jar becomes one row of the answer. That's all GROUP BY does.
@end

```run
SELECT pay_by,
       COUNT(*)              AS bills,
       SUM(quantity * price) AS money
FROM sales
GROUP BY pay_by
ORDER BY money DESC;
```

If you've made a **pivot table** in Excel, this is the same thing. `GROUP BY` is what you drag into Rows. `SUM` is what you drag into Values.

## Now a real discovery
```run
SELECT item,
       SUM(quantity)         AS pieces,
       SUM(quantity * price) AS money
FROM sales
GROUP BY item
ORDER BY money DESC;
```

Look closely. Masala Chai sells the most pieces: 15. But **Cold Coffee earns the most money**, with only 4!

@art chat
{"items":[["boss","So chai isn't our star?"],["you","Chai brings the people in. Cold coffee brings the money in."],["boss","Put cold coffee on the big board outside!"]]}
This is data analytics. Not the query, but what somebody does after reading it.
@end

## The one rule of GROUP BY
Every column after SELECT must be either

- written in **GROUP BY**, or
- inside a helper like **SUM** or **COUNT**.

Break it, and SQL complains:

```run fails
SELECT pay_by, customer, SUM(quantity * price) AS money
FROM sales
GROUP BY pay_by;
```

Think about the UPI jar. It becomes **one** row, but many customers are inside. Whose name should SQL write there? It can't choose, so it stops.

## Group by two things
Put two columns, and you get a jar for every pair that exists:

```run
SELECT category, pay_by, SUM(quantity * price) AS money
FROM sales
GROUP BY category, pay_by
ORDER BY category, money DESC;
```

## Keep only some groups: HAVING
"Which items earned ₹200 or more?" Your hand goes to WHERE. But WHERE works on single bills, **before** the jars are filled. To check a full jar, use `HAVING`:

```run
SELECT item, SUM(quantity * price) AS money
FROM sales
GROUP BY item
HAVING SUM(quantity * price) >= 200
ORDER BY money DESC;
```

| | WHERE | HAVING |
|---|---|---|
| Looks at | One row | A whole group |
| When | Before grouping | After grouping |
| Example | Only drinks | Only items that earned ₹200 |

They work nicely together. Only drinks, and only those that were sold at least three times:

```run
SELECT item, COUNT(*) AS times_sold
FROM sales
WHERE category = 'Drink'
GROUP BY item
HAVING COUNT(*) >= 3;
```

::: class
A school trip. At the bus door the teacher checks every child: "Do you have a ticket?" That's WHERE. Later she counts each group: "Groups with fewer than three children, please join another." That's HAVING.
:::

@art flow
{"items":[["1. FROM","Bring all the bills"],["2. WHERE","Throw out single bills"],["3. GROUP BY","Fill the jars"],["4. HAVING","Remove whole jars"],["5. SELECT","Write the totals"],["6. ORDER BY","Line them up"],["7. LIMIT","Keep the first few"]]}
The full order of work. This is the last time the list grows.
@end

## How are the ratings spread?
Remember the average of 4.1? This shows what's behind it:

```run
SELECT rating, COUNT(*) AS sales
FROM sales
GROUP BY rating
ORDER BY rating DESC;
```

The empty ones get a jar of their own. Now the owner can see the one 2-star sale that the average was hiding.

## Practice
::: try How much has each customer spent? Biggest spender first, and leave out the ones with no name.
```run
SELECT customer, SUM(quantity * price) AS spent
FROM sales
WHERE customer IS NOT NULL
GROUP BY customer
ORDER BY spent DESC, customer;
```
Asha and Neha have spent the same. But Asha came four times, and Neha only once. Who would you call a regular?
:::
::: try Which customers came on 3 or more different days?
```run
SELECT customer, COUNT(DISTINCT sold_on) AS days
FROM sales
WHERE customer IS NOT NULL
GROUP BY customer
HAVING COUNT(DISTINCT sold_on) >= 3
ORDER BY days DESC, customer;
```
These are your regulars. Neha bought two things on the same day, so for days she counts once.
:::
::: try Show the average rating of each item, to one decimal place.
```run
SELECT item, ROUND(AVG(rating), 1) AS stars, COUNT(rating) AS ratings
FROM sales
GROUP BY item
ORDER BY stars DESC, item;
```
Always show how many ratings there were. Poha looks perfect, but only one person rated it.
:::

### A "stupid" question: WHERE and HAVING both filter. Why two words?
Because of *when*. `WHERE` checks each person at the door, before the groups are made. `HAVING` looks at the finished groups. Before the door there are no groups yet, so you can't ask about them.

