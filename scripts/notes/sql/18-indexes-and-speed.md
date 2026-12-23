# When a Query Is Slow
> Why some queries take minutes, what an index does, and simple habits that make your queries fast.
part: Behind the tables
---
## From 20 rows to 2 crore
At Chai Corner everything is instant. In your first job, a table may have crores of rows, and a careless query can run for ten minutes. Let's learn why, and what you can do about it.

## Reading the whole book
How would you find "samosa" in a cookbook? You wouldn't read all 500 pages. You'd open the **index** at the back, find "Samosa, page 212", and jump.

A database is the same. Without an index, it reads every row. That's called a **full scan**. With an index, it jumps.

@art tree
An index is kept in order, like a dictionary. A few quick choices, and you're at the right place. Everything else stays unopened.
@end

```run
CREATE INDEX idx_ordered_on ON orders (ordered_on);

SELECT id, ordered_on FROM orders WHERE ordered_on = '2026-02-14';
```

The question looks the same as always. You don't use an index by name. MySQL notices it and uses it when it helps. A primary key has an index from birth.

## So why not index everything?
Because each index is another sorted list to keep up to date. Every new order must be written into all of them. Reading gets faster, and writing gets a little slower.

Good columns for an index are the ones you often use in **WHERE** and in **JOIN ... ON**. As an analyst you usually don't create them. You ask the data team: "I filter by order date every day. Could we have an index on it?" They'll be impressed.

## Ask MySQL for its plan
Put `EXPLAIN` in front of a query, and MySQL tells you how it would work, without doing it:

```run
EXPLAIN SELECT * FROM orders WHERE id = 7;
```

You don't have to understand every column. Look at two. **key** is the index it will use, and here it's the primary key. **rows** is how many rows it expects to read. Only one!

```run
EXPLAIN SELECT * FROM orders WHERE pay_by = 'Card';
```

Now **key** is NULL, so there's no index to help, and **rows** is 20. That's the full scan. For twenty rows, who cares? For two crore, you do.

## Don't hide the column
An index on a date is sorted by date. If you wrap the column in a function, MySQL can't use that order any more:

| Slow | Fast |
|---|---|
| `WHERE YEAR(sold_on) = 2026` | `WHERE sold_on >= '2026-01-01' AND sold_on < '2027-01-01'` |
| `WHERE name LIKE '%sha'` | `WHERE name LIKE 'Ash%'` |

::: class
A dictionary is sorted by the first letter. "Words that start with *ca*" is easy. "Words that end with *ing*" means reading the whole dictionary. The index is there. It just can't help you.
:::

## Habits of fast analysts
1. **Ask for few columns.** `SELECT *` on a wide table carries a lot of luggage.
2. **Filter early.** One month is much faster than five years.
3. **Try it small first.** Test on a single day, and then run the full thing.
4. **Join on ids**, which have indexes, and not on names.
5. **Don't sort if nobody needs it.** Sorting crores of rows is hard work.
6. **Save results you use again.** Make a small summary table instead of adding up five years every morning.

::: mistake
Believing that `LIMIT 10` makes every query fast. With `ORDER BY`, the database may still have to look at every row before it knows which ten come first.
:::

Some big warehouses, such as BigQuery, charge for how much data your query reads. There, `SELECT *` doesn't just waste time. It wastes money.

## Practice
::: ask Your query has run for 15 minutes. What do you do?
Stop it. Then check: did I forget a WHERE? Did I forget an ON, so every row is meeting every other row? Try it on one day of data. If it's still slow, look at EXPLAIN or ask the data team.
:::
::: ask Which is faster to find, if there's an index on joined: customers who joined in March, written as MONTH(joined) = 3, or as a range of dates?
The range. It reads only the March part of the sorted list. `MONTH(joined)` must be worked out for every row. Also, it would bring the March of every year.
:::
::: try Write "orders in February 2026" in the way an index can help.
```run
SELECT COUNT(*) AS february_orders
FROM orders
WHERE ordered_on >= '2026-02-01' AND ordered_on < '2026-03-01';
```
Less than 1 March, so you never need to remember how many days February has.
:::

### A "stupid" question: if an index makes it fast, why isn't there one on everything already?
Because somebody has to keep it up to date. Each new row must be written into every index too. Ten indexes: ten more notebooks to fill in for every single sale.

