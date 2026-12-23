# Joining Two Tables
> Why a business keeps many small tables, how ids connect them, and how JOIN brings matching rows together.
part: More than one table
---
Your phone has a contact called "Papa". In the call list it only says "Papa, 4 minutes". It doesn't repeat his number, his photo and his birthday at every call. It looks them up. That looking up is what a JOIN does.

## A small confession
The `sales` sheet you've been using was made easy on purpose. Real databases don't keep everything in one sheet. Here's how Chai Corner really stores a sale:

```run
SELECT * FROM orders LIMIT 4;
```

Where's the name? Where's the item? We only see `customer_id` 1 and `item_id` 1. Those are **ids**, and they point to other tables.

@art tables
Three tables. Customers live in one, the menu in another, and an order only writes down who and what, as numbers.
@end

## Why split it up?
Think of your phone. You saved your friend's number once, in Contacts. Every chat and every call only points to that contact. If your friend changes their photo, you don't edit a thousand messages.

It's the same here. If Asha moves to a new area, we change **one** row in `customers`, and all her orders are still right.

Two words you'll hear every day at work:

- A **primary key** is a row's own number. No two rows share it. Like a roll number in class. Here it's `id`.
- A **foreign key** is a number that points to a row in another table. `customer_id` in `orders` points to `id` in `customers`.

## Match it with your fingers
Put one finger on an order, read its `customer_id`, and find that id in customers with your other finger. That's a join. Really, that's all.

@art match
{"left":["orders (customer_id)",["Order 1  (1)","Order 2  (2)","Order 3  (3)","Order 4  (1)"]],"right":["customers",["1  Asha","2  Ravi","3  Meera"]],"links":[[0,0],[1,1],[2,2],[3,0]],"keep":"all"}
Orders 1 and 4 both point to Asha. Her name is written once and used twice.
@end

## Your first JOIN
```run
SELECT orders.id, customers.name, orders.ordered_on
FROM orders
JOIN customers ON customers.id = orders.customer_id
WHERE orders.id <= 4
ORDER BY orders.id;
```

@art sentence
{"items":[["FROM orders","Start with the orders"],["JOIN customers","and bring the customers table next to it"],["ON customers.id = orders.customer_id","Put two rows together when these numbers match"]]}
ON is the matching rule. Without it, SQL wouldn't know whose order is whose.
@end

Both tables have a column called `id`. So we say which one we mean: `orders.id` is "the id from orders".

Typing long table names is tiring. Give each a short nickname, right after its name:

```run
SELECT o.id, c.name, o.ordered_on
FROM orders o
JOIN customers c ON c.id = o.customer_id
WHERE o.id <= 4
ORDER BY o.id;
```

`o` for orders, `c` for customers. Everyone writes it this way.

## Three tables? Just join again
We want the customer **and** the item. Join one, then join the next:

```run
SELECT o.id, c.name AS customer, i.name AS item,
       o.quantity * i.price AS bill
FROM orders o
JOIN customers c ON c.id = o.customer_id
JOIN items     i ON i.id = o.item_id
ORDER BY o.id
LIMIT 5;
```

Look who's back: it's your old `sales` sheet! You've just built it yourself.

Now do you see something missing? After order 4 comes order **6**. Order 5 has vanished. Keep that thought for the next chapter.

## Everything you know still works
A joined table is just a wider table. WHERE, GROUP BY and ORDER BY work as before. Which area spends the most?

```run
SELECT c.area, COUNT(*) AS orders_made, SUM(o.quantity * i.price) AS money
FROM orders o
JOIN customers c ON c.id = o.customer_id
JOIN items     i ON i.id = o.item_id
GROUP BY c.area
ORDER BY money DESC;
```

The `sales` sheet couldn't answer this, because it has no area. Joining tables is how you answer questions that no single table can.

And the one the owner has been waiting for, the real **profit** of each item:

```run
SELECT i.name,
       SUM(o.quantity * i.price)            AS money,
       SUM(o.quantity * (i.price - i.cost)) AS profit
FROM orders o
JOIN items i ON i.id = o.item_id
GROUP BY i.name
ORDER BY profit DESC;
```

Chai and cold coffee are now neck and neck. Cold coffee earns more money, but it also costs more to make.

::: mistake
Forgetting ON, or writing the wrong one, such as `ON c.id = o.id`. SQL won't complain. It happily puts the wrong people next to the wrong orders. After every join, take one row and check it by hand.
:::

### A "stupid" question: why don't we leave everything in one big table, then we'd never need a JOIN?
Try it for one month. Then the price of chai changes, and you have to correct it in 4,000 places. You'll miss three. Those three are the reason JOIN exists.

::: remember
**Write a join in three steps.** Which table do I start from? Which table has the missing fact? Which two columns hold the same number?
:::

## Practice
::: try Show each order's id, the item's name and its category.
```run
SELECT o.id, i.name, i.category
FROM orders o
JOIN items i ON i.id = o.item_id
ORDER BY o.id
LIMIT 6;
```
:::
::: try What has Meera bought from us, and when?
```run
SELECT o.ordered_on, i.name AS item, o.quantity
FROM customers c
JOIN orders o ON o.customer_id = c.id
JOIN items  i ON i.id = o.item_id
WHERE c.name = 'Meera'
ORDER BY o.ordered_on;
```
:::
::: ask If you know VLOOKUP or XLOOKUP in Excel, how is a join different?
The idea is the same: use an id to fetch a fact from another sheet. But a lookup brings one value from the first match. A join brings as many columns as you like, and **every** matching row.
:::
