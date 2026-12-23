# Growth, Regulars and Returning Customers
> The questions companies really pay analysts for: are we growing, who are our best customers, and do people come back?
part: Think like an analyst
---
## From queries to questions
You now know enough SQL to work as a junior analyst. Truly. What's left is learning **which questions to ask**. This chapter has five that fit almost any business, be it a café, an app or a hospital.

A number that a business watches regularly is called a **metric** or a **KPI** (key performance indicator). Money per month is one. Let's build a few.

## 1. Are we growing?
Growth compares now with before: the change, divided by the old value, times 100.

```run
WITH months AS (
  SELECT DATE_FORMAT(sold_on, '%Y-%m') AS month, SUM(quantity * price) AS money
  FROM sales
  GROUP BY month
)
SELECT month, money,
       LAG(money) OVER (ORDER BY month) AS month_before,
       ROUND(100 * (money - LAG(money) OVER (ORDER BY month))
                 / LAG(money) OVER (ORDER BY month), 1) AS growth_percent
FROM months
ORDER BY month;
```

February grew by 107.4%. Sounds amazing! But it's ₹270 to ₹560, at a tiny café, with one Valentine's evening inside.

::: mistake
Reporting a big percentage without the real numbers. "Sales grew 100%" may mean from one cookie to two. Always write both.
:::

## 2. Where does the money come from?
Each item's share of the total, and the shares added up as we go down:

```run
WITH totals AS (
  SELECT item, SUM(quantity * price) AS money
  FROM sales
  GROUP BY item
)
SELECT item, money,
       ROUND(100 * money / SUM(money) OVER (), 1) AS share,
       ROUND(100 * SUM(money) OVER (ORDER BY money DESC) / SUM(money) OVER (), 1) AS adding_up
FROM totals
ORDER BY money DESC;
```

The top three items, out of seven on the menu, bring in almost 70% of the money. In most businesses a few things do most of the work. People call it the **80/20 rule**. It's a habit of nature, not an exact law, so measure it each time.

@art bars
{"items":[["Cold Coffee",320,"₹320"],["Masala Chai",300,"₹300"],["Filter Coffee",200,"₹200"],["Samosa",180,"₹180"],["Cookie",100,"₹100"],["Poha",90,"₹90"]]}
Sort your bars from big to small, and the story tells itself.
@end

## 3. Who are our best customers?
Spending alone isn't the answer. Analysts look at three things, called **RFM**:

- **Recency:** how many days since the last visit?
- **Frequency:** how many visits?
- **Money:** how much in total?

```run
SELECT customer,
       DATEDIFF('2026-03-31', MAX(sold_on)) AS days_ago,
       COUNT(DISTINCT sold_on)              AS visits,
       SUM(quantity * price)                AS spent
FROM sales
WHERE customer IS NOT NULL
GROUP BY customer
ORDER BY spent DESC, visits DESC;
```

Asha and Neha both spent ₹210. But Asha comes often, and Neha came once and disappeared. Same money, very different people. So give them different names:

```run
WITH rfm AS (
  SELECT customer,
         DATEDIFF('2026-03-31', MAX(sold_on)) AS days_ago,
         COUNT(DISTINCT sold_on)              AS visits
  FROM sales
  WHERE customer IS NOT NULL
  GROUP BY customer
)
SELECT customer, days_ago, visits,
       CASE
         WHEN visits >= 3   THEN 'Regular'
         WHEN days_ago > 30 THEN 'Slipping away'
         WHEN visits = 1    THEN 'New'
         ELSE 'Growing'
       END AS kind
FROM rfm
ORDER BY visits DESC, days_ago;
```

This is called **segmentation**: splitting people into groups you can treat differently. Regulars get a thank you. Those slipping away get a "we miss you".

## 4. Do people come back?
A café can look busy and still be dying, if every customer comes once and never again. **Retention** asks: of the people who first came in January, how many were here in February? And in March?

People who started in the same month are called a **cohort**. Like a college batch: the batch of January, the batch of February.

```run
WITH firsts AS (
  SELECT customer, DATE_FORMAT(MIN(sold_on), '%Y-%m') AS batch
  FROM sales
  WHERE customer IS NOT NULL
  GROUP BY customer
)
SELECT f.batch,
       COUNT(DISTINCT f.customer) AS people,
       COUNT(DISTINCT CASE WHEN MONTH(s.sold_on) = 1 THEN s.customer END) AS jan,
       COUNT(DISTINCT CASE WHEN MONTH(s.sold_on) = 2 THEN s.customer END) AS feb,
       COUNT(DISTINCT CASE WHEN MONTH(s.sold_on) = 3 THEN s.customer END) AS mar
FROM firsts f
JOIN sales s ON s.customer = f.customer
GROUP BY f.batch
ORDER BY f.batch;
```

Read the first line: three people started in January. Two of them came in February, and all three in March. That's a healthy little café.

::: class
Think of a gym in January. Hundreds join. The gym that counts only new members is thrilled. The gym that counts who is still there in March knows the truth.
:::

## 5. What is bought together?
Neha had a cold coffee **and** a cookie on the same day. If that happens often, sell them as a combo. Join the sales to themselves: same person, same day, different item.

```run
SELECT a.item AS one_item, b.item AS with_this, COUNT(*) AS times
FROM sales a
JOIN sales b ON b.customer = a.customer
            AND b.sold_on  = a.sold_on
            AND b.item     > a.item
GROUP BY a.item, b.item
ORDER BY times DESC, one_item;
```

`b.item > a.item` sounds odd. It keeps "Cookie with Coffee" and drops the same pair the other way round. When an online shop says "Bought together", it's a grown-up version of this idea.

## From a number to a decision
An analyst's job isn't finished when the query runs. Every finding needs three lines:

1. **What:** Asha's visits are getting further apart.
2. **So what:** She's one of our two best customers, and we may lose her.
3. **Now what:** Send her a free chai this week, and check again in a month.

### A "stupid" question: how do I know which question to ask?
Ask the owner what keeps them awake. "Do they come back?" is worth more than twenty clever queries. *Sawaal sahi ho, toh SQL chhoti cheez hai.*

::: remember
**What, so what, now what.** If you can't fill in the third line, keep digging.
:::

## Practice
::: try For each month, find the number of different customers and the money per customer.
```run
SELECT DATE_FORMAT(sold_on, '%Y-%m') AS month,
       COUNT(DISTINCT customer)      AS customers,
       ROUND(SUM(quantity * price) / COUNT(DISTINCT customer), 1) AS money_each
FROM sales
WHERE customer IS NOT NULL
GROUP BY month
ORDER BY month;
```
March had more customers than January. So March isn't weak because people left. They just bought smaller things. Now the owner knows what to fix.
:::
::: try What percentage of named customers came on more than one day?
```run
WITH visits AS (
  SELECT customer, COUNT(DISTINCT sold_on) AS days
  FROM sales
  WHERE customer IS NOT NULL
  GROUP BY customer
)
SELECT ROUND(100 * SUM(CASE WHEN days > 1 THEN 1 ELSE 0 END) / COUNT(*), 1) AS repeat_percent
FROM visits;
```
This is the **repeat rate**.
:::
::: ask Sales went up in the same month we painted the walls yellow. Did the paint do it?
You can't tell. It could be the weather, a festival, or exam season. Two things happening together doesn't mean one caused the other. To find out, paint one branch and not the other, then compare. That's called an **A/B test**.
:::
