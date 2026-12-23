# Dates, Months and Trends
> Turning dates into months and weekdays, counting days between two dates, and seeing whether a business is growing.
part: Answers from numbers
---
## Every business asks "when?"
Are we growing? Which day is the busiest? When did Asha last visit? All of these need dates.

A date looks like text, but to MySQL it's a real day. It knows that January has 31 days, and that 2028 is a leap year. So you can ask a date for its parts:

```run
SELECT sold_on,
       YEAR(sold_on)      AS year_no,
       MONTH(sold_on)     AS month_no,
       MONTHNAME(sold_on) AS month_name,
       DAYNAME(sold_on)   AS day_name
FROM sales
WHERE id IN (1, 8, 19);
```

## Money for each month
This is the most common report in the world. Make a month out of each date, then group by it:

```run
SELECT DATE_FORMAT(sold_on, '%Y-%m') AS month,
       COUNT(*)                      AS bills,
       SUM(quantity * price)         AS money
FROM sales
GROUP BY month
ORDER BY month;
```

@art monthly
{"items":[["January",270],["February",560],["March",360]]}
February jumped, then March fell. A picture says it faster than a table.
@end

`'%Y-%m'` means "the year, a dash, the month". It's the safest way to write a month, because `2026-02` always sorts after `2026-01`, and this year's January never mixes with last year's.

::: mistake
Grouping by `MONTHNAME` alone. It sorts by spelling, so April comes before January. And January 2025 and January 2026 fall into the same jar.
:::

## Don't stop at the number
February was double January. Why? Ask one more question:

```run
SELECT sold_on, customer, item, quantity * price AS bill
FROM sales
WHERE sold_on BETWEEN '2026-02-01' AND '2026-02-28'
ORDER BY bill DESC
LIMIT 3;
```

The biggest bill came on 14 February. Valentine's Day! One happy evening, and perhaps not real growth. The number tells you **what**. The next question tells you **why**.

## Which day is busy?
```run
SELECT DAYNAME(sold_on)      AS day_name,
       COUNT(*)              AS bills,
       SUM(quantity * price) AS money
FROM sales
GROUP BY DAYNAME(sold_on), WEEKDAY(sold_on)
ORDER BY WEEKDAY(sold_on);
```

`WEEKDAY` gives Monday the number 0 and Sunday the number 6. We don't show it. We only use it to keep the days in order.

But notice which days are missing. Perhaps the café sold nothing on a Tuesday, or perhaps nobody wrote it down. SQL shows only what exists. It never says, "By the way, Tuesday isn't here."

## Days between two dates
`DATEDIFF(later, earlier)` counts the days. Suppose today is 31 March 2026. Who hasn't visited for a while?

```run
SELECT customer,
       MAX(sold_on)                         AS last_visit,
       DATEDIFF('2026-03-31', MAX(sold_on)) AS days_ago
FROM sales
WHERE customer IS NOT NULL
GROUP BY customer
ORDER BY days_ago DESC;
```

Neha hasn't come for 45 days. Send her a message: "We miss you! Have a cookie on us."

In real work you'd write `CURDATE()`, which always means today. We used a fixed date so that your answer matches this page.

| You want | Write |
|---|---|
| Today | `CURDATE()` |
| 7 days later | `DATE_ADD(d, INTERVAL 7 DAY)` |
| One month earlier | `DATE_SUB(d, INTERVAL 1 MONTH)` |
| Days between | `DATEDIFF(later, earlier)` |
| Pretty date | `DATE_FORMAT(d, '%d %b %Y')` |

```run lone
SELECT DATE_ADD('2026-01-31', INTERVAL 7 DAY)   AS a_week_later,
       DATE_ADD('2026-01-31', INTERVAL 1 MONTH) AS a_month_later,
       DATE_FORMAT('2026-02-14', '%d %b %Y')    AS pretty;
```

There's no 31 February, so MySQL gives you the last day it can. Sensible.

## When a date arrives as text
Files from different people write dates in different ways. `'05/02/2026'` is 5 February in India and 2 May in America. Tell MySQL how to read it:

```run lone
SELECT STR_TO_DATE('05/02/2026', '%d/%m/%Y') AS indian_way,
       STR_TO_DATE('05/02/2026', '%m/%d/%Y') AS american_way;
```

Same text, three months apart. Always ask where a file came from.

### A "stupid" question: why is a date written back to front, year first?
Because then it sorts correctly by itself. `2026-02-01` comes before `2026-11-01`, letter by letter. With `01-02-2026` all the firsts would stand together, and nobody in the world agrees on which one is the month.

::: remember
Other databases use other names for date functions. PostgreSQL writes `TO_CHAR` or `DATE_TRUNC` where MySQL writes `DATE_FORMAT`. The ideas are the same. Nobody remembers all the spellings. Everyone looks them up.
:::

## Practice
::: try How many new customers joined in each month?
```run
SELECT DATE_FORMAT(joined, '%Y-%m') AS month, COUNT(*) AS new_customers
FROM customers
GROUP BY month
ORDER BY month;
```
:::
::: try How much did we earn on weekends (Saturday and Sunday) and on the other days?
```run
SELECT CASE WHEN WEEKDAY(sold_on) >= 5 THEN 'Weekend' ELSE 'Weekday' END AS kind,
       SUM(quantity * price) AS money
FROM sales
GROUP BY kind;
```
You mixed a date, a CASE and a GROUP BY. Look how far you've come.
:::
::: ask March earned ₹360 and February ₹560. The last sale in our data is on 21 March. Is the café in trouble?
You can't say yet! Our March may stop on the 21st, so you'd be comparing three weeks with four. Always check that both periods are complete before you compare them. This is one of the most common mistakes in real reports.
:::
