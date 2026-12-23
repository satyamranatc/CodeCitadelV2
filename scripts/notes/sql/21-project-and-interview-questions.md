# Your First Project and Interview Questions
> A full analysis of Chai Corner from start to finish, how to show it to others, and the questions interviewers ask.
part: At work
---
## The owner's message
@art chat
{"items":[["boss","We've been open for three months, and I have a little money to spend. A new drink? More snacks? Or bringing customers back? Please check the data and tell me by Friday."]]}
One message, and a whole project inside it.
@end

No table names. No columns. That's how real work arrives. Let's do it together, step by step.

## Step 1: understand before you type
Write down what you need to know, in plain words:

1. How is the business doing overall?
2. What earns the most, and what's the profit?
3. Who buys, and do they return?
4. Can I trust this data?

We begin with the last one.

## Step 2: check the data
```run
SELECT COUNT(*)                                          AS all_rows,
       COUNT(DISTINCT id)                                AS different_ids,
       MIN(sold_on)                                      AS first_day,
       MAX(sold_on)                                      AS last_day,
       SUM(CASE WHEN customer IS NULL THEN 1 ELSE 0 END) AS no_name,
       SUM(CASE WHEN rating   IS NULL THEN 1 ELSE 0 END) AS no_rating
FROM sales;
```

Nothing is repeated. Two sales have no name, and four have no rating. The last sale is on 21 March, so March may not be complete. Write this down. It goes into your report.

## Step 3: the big picture
```run
SELECT DATE_FORMAT(sold_on, '%Y-%m')            AS month,
       SUM(quantity * price)                    AS money,
       COUNT(*)                                 AS bills,
       COUNT(DISTINCT customer)                 AS named_customers,
       ROUND(SUM(quantity * price) / COUNT(*), 1) AS average_bill
FROM sales
GROUP BY month
ORDER BY month;
```

The number of bills hardly changes. February was best because the **average bill** was bigger.

## Step 4: what earns?
```run
SELECT i.category, i.name,
       SUM(o.quantity)                              AS pieces,
       SUM(o.quantity * (i.price - i.cost))         AS profit,
       ROUND(100 * (i.price - i.cost) / i.price, 1) AS kept_from_100
FROM items i
LEFT JOIN orders o ON o.item_id = i.id
GROUP BY i.id, i.category, i.name, i.price, i.cost
ORDER BY profit DESC;
```

`kept_from_100` is the **margin**: from every ₹100 of sales, how much stays with the café. All of the items keep around 55 to 63. Two drinks bring most of the profit. And Green Tea is sleeping at the bottom.

## Step 5: do people return?
```run
WITH visits AS (
  SELECT customer, COUNT(DISTINCT sold_on) AS days,
         SUM(quantity * price)             AS spent
  FROM sales
  WHERE customer IS NOT NULL
  GROUP BY customer
)
SELECT CASE WHEN days > 1 THEN 'Came back' ELSE 'Came once' END AS kind,
       COUNT(*)             AS people,
       ROUND(AVG(spent), 1) AS money_each
FROM visits
GROUP BY kind
ORDER BY people DESC;
```

Five of seven came back. And a person who returns spends more in total.

## Step 6: say it simply
The owner will read five lines, not five queries. Like this:

**Spend on bringing people back, and keep the menu as it is.**

- People who return spend about ₹164 each, and those who came once about ₹130.
- Cold coffee and masala chai make more than half of the profit. Don't touch them.
- Green Tea has not sold once. Replace it, or let people taste it for free.
- First step: a "fifth chai free" card for one month. Then we count returning customers again.
- *Please note:* this is only 20 sales, and March may not be complete.

@art chat
{"items":[["boss","Clear! I'll print the cards tomorrow."],["you","And I'll check the numbers again in a month."],["sql","I'll be here. Keep your queries, you'll need them."]]}
The answer came first, then the reasons, then the next step, and an honest note at the end.
@end

## Now build your own
A project you made yourself is worth more than five certificates. Pick something you care about:

- Your own UPI spending for three months, from your bank statement.
- Cricket matches: which teams win after losing the toss?
- A free dataset from Kaggle or data.gov.in about films, crops, weather or trains.

Then put four things on GitHub or in a short document: the question, your SQL file, two or three charts, and the answer in five lines. If it's your own bank data, change the names and numbers first.

## Query questions
Try each one on paper before you open it.

::: try 1. Find the second highest price on the menu.
```run
SELECT MAX(price) AS second_highest
FROM items
WHERE price < (SELECT MAX(price) FROM items);
```
Or DENSE_RANK, which also works for the third or the tenth. Say both, and explain the difference.
:::
::: try 2. Find customers who have never placed an order.
```run
SELECT c.name
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;
```
:::
::: try 3. Find values that appear more than once. Which ages are shared by two or more customers?
```run
SELECT age, COUNT(*) AS people
FROM customers
GROUP BY age
HAVING COUNT(*) > 1;
```
:::
::: try 4. Find the best-selling item, by pieces, in each category.
```run
WITH totals AS (
  SELECT category, item, SUM(quantity) AS pieces
  FROM sales GROUP BY category, item
),
ranked AS (
  SELECT totals.*, RANK() OVER (PARTITION BY category ORDER BY pieces DESC) AS place
  FROM totals
)
SELECT category, item, pieces FROM ranked WHERE place = 1;
```
:::
::: try 5. Show each month's money with the running total.
```run
WITH months AS (
  SELECT DATE_FORMAT(sold_on, '%Y-%m') AS month, SUM(quantity * price) AS money
  FROM sales GROUP BY month
)
SELECT month, money, SUM(money) OVER (ORDER BY month) AS so_far
FROM months
ORDER BY month;
```
:::
::: try 6. Who ordered in January but not in February?
```run
SELECT DISTINCT s.customer
FROM sales s
WHERE s.sold_on >= '2026-01-01' AND s.sold_on < '2026-02-01'
  AND s.customer IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM sales f
    WHERE f.customer = s.customer
      AND f.sold_on >= '2026-02-01' AND f.sold_on < '2026-03-01'
  );
```
:::
::: try 7. Which customers are older than the person who invited them?
```run
SELECT c.name, c.age, f.name AS invited_by, f.age AS their_age
FROM customers c
JOIN customers f ON f.id = c.invited_by
WHERE c.age > f.age
ORDER BY c.id;
```
The classic version is "employees who earn more than their manager". It's the same join.
:::
::: try 8. What percentage of sales was paid by UPI?
```run
SELECT ROUND(100 * SUM(CASE WHEN pay_by = 'UPI' THEN 1 ELSE 0 END) / COUNT(*), 1) AS upi_percent
FROM sales;
```
Ask them: "Percentage of bills, or of money?" That question alone gets you a smile.
:::

## Talking questions
::: ask What's the difference between WHERE and HAVING?
WHERE filters rows before grouping. HAVING filters groups after it.
:::
::: ask In what order does SQL work?
FROM and JOIN, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT. That's why a nickname made in SELECT can't be used in WHERE.
:::
::: ask INNER JOIN and LEFT JOIN?
INNER keeps only the pairs that match. LEFT keeps every row of the first table, with NULL where there's no match. Use LEFT when you must not lose anyone.
:::
::: ask COUNT(*), COUNT(column) and COUNT(DISTINCT column)?
All rows; rows where the column isn't empty; and different values.
:::
::: ask RANK, DENSE_RANK and ROW_NUMBER?
After a tie for first place, RANK gives 3, DENSE_RANK gives 2, and ROW_NUMBER never ties at all.
:::
::: ask What's the difference between GROUP BY and a window function?
GROUP BY makes one row for each group. A window function keeps every row and writes the group's result beside it.
:::
::: ask UNION and UNION ALL?
Both put one result under another. UNION also removes repeated rows, which is slower.
:::
::: ask Primary key and foreign key?
A primary key is the row's own unique number. A foreign key points to a primary key in another table.
:::
::: ask How do you handle NULLs?
First find out what they mean. Then keep, fill or leave out, and say which you did. Remember that AVG skips them, and that `= NULL` never finds them.
:::
::: ask Sales fell by 20% last week. What do you do?
Don't panic. First check the data: are all days there? Then break it down: which product, which city, new or old customers? Find **where** it fell before you guess **why**. Then look outside: a holiday, a price change, a broken payment page.
:::

## In the interview room
1. **Say the question back** in your own words.
2. **Tell your plan** before writing: "First I'll total per customer, then rank."
3. **Test it** on two rows, out loud.
4. **Mention the tricky part:** ties, NULLs, customers with no orders.

It's fine to say, "I don't remember the exact name of that function. I'd look it up, and here's what I need it to do." Everyone looks things up.

## Look how far you've come
On day one, you learned what a row is. Today you took a vague message, checked the data, found the answer and gave advice that somebody can act on.

Keep the café in mind when you get stuck: the guard at the door, the jars on the shelf, the two fingers that match, the cash box that never forgets. The spelling you can always look up.

Now go and find some data you're curious about. And have a chai first. You've earned it.

### A "stupid" question: in the interview, what if I don't know the answer?
Say what you *do* know and think aloud: "I'd first group by customer, then I'm not sure how to pick the largest." They're looking for someone who thinks. The function name can be looked up in ten seconds.

