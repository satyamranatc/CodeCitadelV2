# Changing Data Safely
> Adding, correcting and deleting rows, the one habit that prevents disasters, and how to undo a mistake.
part: Behind the tables
---
## Up to now you only looked
SELECT is a pair of eyes. This chapter gives you hands. Three commands change the rows: `INSERT` adds, `UPDATE` corrects, and `DELETE` removes.

In many companies, analysts are only allowed to look. That's a good thing! But you'll still need these for your own tables and for cleaning files.

## INSERT: add rows
```run
INSERT INTO customers (id, name, area, age, joined)
VALUES (9, 'Isha', 'Palasia', 23, '2026-04-02');

SELECT id, name, area, invited_by FROM customers WHERE id = 9;
```

Always write the column names. Then nothing breaks when someone adds a column later. We didn't say who invited Isha, so that cell is NULL.

## UPDATE: correct rows
Neha finally told us where she lives:

```run
UPDATE customers
SET area = 'Vijay Nagar'
WHERE name = 'Neha';

SELECT name, area FROM customers WHERE name = 'Neha';
```

@art sentence
{"items":[["UPDATE customers","In the customers table"],["SET area = 'Vijay Nagar'","change the area to Vijay Nagar"],["WHERE name = 'Neha'","but only for Neha!"]]}
The last line is small, and it's the most important line in this chapter.
@end

## DELETE: remove rows
```run
DELETE FROM customers
WHERE id = 8;

SELECT COUNT(*) AS customers_left FROM customers;
```

Dev had no orders, so we could remove that row. With Asha, MySQL would refuse, because her orders still point to her.

## The scariest mistake in SQL
What if you forget WHERE?

```run
UPDATE items SET price = 10;

SELECT name, price FROM items;
```

Everything costs ₹10. Cold coffee too. There was no warning and no "Are you sure?".

@art chat
{"items":[["you","I only wanted to change the samosa..."],["sql","You said: change the price to 10. You didn't say whose. So I did everyone."],["boss","WHY IS THERE A LINE OUTSIDE MY SHOP?"]]}
SQL does exactly what you say, and not what you mean.
@end

### A "stupid" question: is there really no undo?
After `COMMIT`, no. Before it, yes: `ROLLBACK`. So begin with `START TRANSACTION`, look, and only then commit. It costs five seconds, and once in your life it saves your job.

::: remember
**Look before you touch.** First write `SELECT * FROM items WHERE name = 'Samosa';` and look at the rows. If they're right, change only the first part to UPDATE or DELETE, and keep the same WHERE.
:::

## A safety net: transactions
MySQL can hold your changes in pencil until you say "final". This is called a **transaction**:

@art transaction
Until COMMIT, nothing is final. ROLLBACK rubs it all out, as if it never happened.
@end

```run
START TRANSACTION;

DELETE FROM orders;
SELECT COUNT(*) AS during FROM orders;

ROLLBACK;
SELECT COUNT(*) AS after_undo FROM orders;
```

We deleted every order, felt cold sweat, and got them all back. If you're happy with the change, write `COMMIT` in place of ROLLBACK.

::: class
It's like a bank transfer. ₹500 leaves your account and ₹500 reaches your friend. If the power goes after the first half, you don't want money floating in the air. Either **both** happen or **neither** does. That promise is why banks trust databases.
:::

ROLLBACK works only if you wrote `START TRANSACTION` first. And it can't bring back a table after `DROP` or `TRUNCATE`.

## The promise has a name: ACID
You'll hear this in interviews. It's four simple promises:

- **Atomic:** all of it happens, or none of it.
- **Consistent:** the rules of the tables are never broken.
- **Isolated:** two people working together don't see each other's half-done work.
- **Durable:** once it's committed, even a power cut can't remove it.

## Copy before you clean
Analysts have an even simpler safety net. Never clean the original. Make a copy and work on that:

```run
CREATE TABLE sales_clean AS
SELECT id, sold_on, COALESCE(customer, 'Walk-in') AS customer,
       item, quantity * price AS bill
FROM sales;

SELECT * FROM sales_clean WHERE id IN (4, 5);
```

`CREATE TABLE ... AS SELECT` turns any answer into a new table. The original stays as it came.

## Practice
::: try Raise the price of all snacks by ₹5, then show the snacks.
```run
UPDATE items SET price = price + 5 WHERE category = 'Snack';
SELECT name, price FROM items WHERE category = 'Snack' ORDER BY id;
```
:::
::: try Inside a transaction, delete the 2-star sale from sales. Count the rows, then undo it.
```run
START TRANSACTION;
DELETE FROM sales WHERE rating = 2;
SELECT COUNT(*) AS during FROM sales;
ROLLBACK;
SELECT COUNT(*) AS after_undo FROM sales;
```
And never really delete bad reviews. They're the most useful ones.
:::
::: ask DELETE, TRUNCATE, DROP. Who removes what?
DELETE removes the rows you choose. TRUNCATE removes all rows and keeps the empty table. DROP removes the table itself.
:::
