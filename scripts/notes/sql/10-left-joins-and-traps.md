# LEFT JOIN: Who Is Missing?
> Keeping the rows that have no match, finding customers who never ordered, joining a table to itself, and the double counting trap.
part: More than one table
---
## The case of the missing order
In the last chapter, order 5 disappeared. Let's count what's left after the join:

```run
SELECT COUNT(*) AS all_orders FROM orders;

SELECT COUNT(*) AS after_join
FROM orders o
JOIN customers c ON c.id = o.customer_id;
```

Two orders are gone. They're the two customers who didn't tell us their name. Their `customer_id` is NULL, so they match nobody, and a plain JOIN keeps **only pairs that match**.

There was no warning. If you had used this to report total money, your number would be wrong.

## LEFT JOIN keeps everybody on the left
```run
SELECT o.id, c.name
FROM orders o
LEFT JOIN customers c ON c.id = o.customer_id
WHERE o.id BETWEEN 4 AND 6
ORDER BY o.id;
```

Order 5 is back. It has no customer, so the name is NULL.

::: class
Couples' night at a party. **JOIN** says, "Only couples may enter." **LEFT JOIN** says, "Everyone from my list may enter. If you came alone, that's fine. We'll leave an empty chair next to you."
:::

"Left" means the table you wrote first, after FROM.

@art venn
{"items":[["JOIN","inner","Only the pairs that match"],["LEFT JOIN","left","Everyone on the left"],["RIGHT JOIN","right","Everyone on the right"],["LEFT JOIN, keep the NULLs","leftonly","On the left, with no match"]]}
You'll use the first two almost every day. RIGHT JOIN is only a LEFT JOIN with the tables swapped.
@end

## Who never came? What never sold?
Some of the best questions in business are about what **didn't** happen. Bring everyone with a LEFT JOIN, then keep only the empty chairs:

```run
SELECT c.name, c.joined
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;
```

Dev joined our list but has never ordered. And remember the seventh item, the one that never appeared in sales?

```run
SELECT i.name, i.price
FROM items i
LEFT JOIN orders o ON o.item_id = i.id
WHERE o.id IS NULL;
```

@art chat
{"items":[["boss","Nobody bought Green Tea? Not once?"],["you","Not once in three months. A list of sales could never show you that, because it only has things that sold."],["boss","Let's give Dev a free green tea then."]]}
Two lonely rows found each other. That's LEFT JOIN for you.
@end

## Counting with zeros
A fair report shows everyone, even those with zero orders:

```run
SELECT c.name, COUNT(o.id) AS orders_made
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
GROUP BY c.id, c.name
ORDER BY orders_made DESC, c.name;
```

::: mistake
Writing `COUNT(*)` here. Dev still has one row, the one with the empty chair, so `COUNT(*)` says 1. `COUNT(o.id)` counts only real orders, and says 0.
:::

## The WHERE that breaks a LEFT JOIN
We want every customer, with their card orders if they have any:

```run
SELECT c.name, o.id AS card_order
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id AND o.pay_by = 'Card'
ORDER BY c.name, o.id;
```

The condition is inside **ON**, so everybody stays. If you move `o.pay_by = 'Card'` to WHERE, the guard asks the empty chairs, "Are you Card?" They can't say yes, so they're thrown out, and your LEFT JOIN has quietly become a plain JOIN.

## The double counting trap
How many customers live in each area? This looks fine:

```run
SELECT c.area, COUNT(*) AS customers
FROM customers c
JOIN orders o ON o.customer_id = c.id
GROUP BY c.area
ORDER BY customers DESC;
```

Nine customers in Palasia? We have only three! Asha appears once **for each of her orders**. The join made copies of her, as it should. We just counted copies.

```run
SELECT c.area,
       COUNT(*)             AS orders_made,
       COUNT(DISTINCT c.id) AS customers
FROM customers c
JOIN orders o ON o.customer_id = c.id
GROUP BY c.area
ORDER BY customers DESC, orders_made DESC;
```

### A "stupid" question: what about RIGHT JOIN? Nobody uses it!
True. It's a LEFT JOIN with the tables the other way round. People read from left to right, so they put the important table on the left and never need the other one.

::: remember
**Count the rows before and after every join.** More rows? Something was copied. Fewer rows? Something was dropped. Neither is always wrong, but you should know why.
:::

## A table can join itself
`invited_by` holds the id of another customer. So who invited whom? Use the same table twice, with two nicknames:

```run
SELECT c.name AS customer, f.name AS invited_by
FROM customers c
JOIN customers f ON f.id = c.invited_by
ORDER BY c.id;
```

Pretend you printed the list twice: one copy for "the customer" and one for "the friend". This is called a **self join**.

## UNION: one list under another
A join puts tables **side by side**. `UNION ALL` puts them **one under the other**. It's handy when every month comes as its own file:

```run
SELECT 'Customer' AS kind, name FROM customers WHERE id <= 2
UNION ALL
SELECT 'Item', name FROM items WHERE id <= 2;
```

Both parts need the same number of columns. `UNION` without ALL also removes repeated rows.

## Practice
::: try Show every item with the number of pieces sold. Show 0 for items that never sold.
```run
SELECT i.name, COALESCE(SUM(o.quantity), 0) AS pieces
FROM items i
LEFT JOIN orders o ON o.item_id = i.id
GROUP BY i.id, i.name
ORDER BY pieces DESC, i.name;
```
The sum of nothing is NULL, not 0. So COALESCE helps.
:::
::: try How many friends has each customer invited? Show only those who invited someone.
```run
SELECT f.name, COUNT(*) AS friends_invited
FROM customers c
JOIN customers f ON f.id = c.invited_by
GROUP BY f.id, f.name
ORDER BY friends_invited DESC, f.name;
```
:::
::: ask Your boss wants the total money. Should you use JOIN or LEFT JOIN from orders to customers?
LEFT JOIN, or don't join customers at all! Money paid by a person without a name is still money. Join only the tables your question needs.
:::
