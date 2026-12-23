# Sorting, Top 5 and Empty Cells
> Putting rows in order, finding the top few, and understanding NULL, the empty cell that confuses everyone once.
part: First steps
---
Morning assembly. The children stand in a line by height, and one boy says, "Sir, I don't know my height." Where does he stand? You'll meet exactly this boy today. In SQL his name is `NULL`.

## Put things in order
The owner says, "Show me the menu, most expensive first." `ORDER BY` sorts the answer:

```run
SELECT name, price
FROM items
ORDER BY price DESC;
```

`DESC` is short for *descending*: big to small. If you leave it out, you get small to big, which is called `ASC`. Text goes from A to Z, and dates from old to new.

### A "stupid" question: if I don't write ORDER BY, in which order do the rows come?
In whatever order was easiest for the database today. It often *looks* sorted, and that's the dangerous part. Tomorrow it may be different. If the order matters, say so.

::: remember
If you don't write ORDER BY, the rows may come in **any** order. They may look sorted today and not tomorrow.
:::

## When two are equal
Two bills can be the same size. Who goes first? Give SQL a second rule, after a comma:

```run
SELECT pay_by, customer, quantity * price AS bill
FROM sales
WHERE customer IN ('Asha', 'Neha', 'Sana')
ORDER BY pay_by, bill DESC;
```

First by way of paying, A to Z. Inside each one, the biggest bill comes first.

## Top 3, top 5, top anything
ORDER BY and LIMIT are best friends. Together they answer every "top" question. The three biggest bills:

```run
SELECT id, customer, item, quantity * price AS bill
FROM sales
ORDER BY bill DESC, id
LIMIT 3;
```

::: class
A teacher asks the class to stand in a line by height, tallest first. That's ORDER BY. Then she says, "First three, come here." That's LIMIT. Do it without the line, and you get any three children.
:::

Want the cheapest three? Take away `DESC`.

## NULL means "we don't know"
Two customers never told us their name. Let's find them. This looks right:

```run
SELECT id, item FROM sales WHERE customer = NULL;
```

Nothing! No error either. Very confusing, the first time.

@art chat
{"items":[["you","Is the customer's name equal to... I don't know?"],["sql","How can I tell? If you don't know, I don't know either. And I only let in a clear yes."]]}
NULL isn't zero and it isn't an empty word. It's a question mark. Nothing is equal to a question mark.
@end

So SQL has special words for it:

```run
SELECT id, item, customer
FROM sales
WHERE customer IS NULL;
```

And `IS NOT NULL` finds the cells that are filled.

## The trap inside "not"
Find every customer who does **not** live in Palasia:

```run
SELECT name, area
FROM customers
WHERE area <> 'Palasia';
```

Where is Neha? Her area is NULL. Is an unknown area different from Palasia? Maybe. SQL can't say a clear yes, so she's quietly left out. If you want her, say so:

```run
SELECT name, area
FROM customers
WHERE area <> 'Palasia' OR area IS NULL;
```

::: mistake
Reporting "four customers live outside Palasia" when one is simply unknown. SQL gave no warning. A good analyst always asks, "Are there empty cells here?"
:::

Don't show the word NULL to your boss, either. `COALESCE` puts something nicer in its place:

```run
SELECT name, COALESCE(area, 'Not told') AS area
FROM customers;
```

## How SQL reads your question
You write SELECT first, but SQL doesn't start there. It works in this order:

@art flow
{"items":[["1. FROM","Bring the table"],["2. WHERE","Keep only some rows"],["3. SELECT","Work out the columns and their nicknames"],["4. ORDER BY","Put them in order"],["5. LIMIT","Keep the first few"]]}
A cook does the same. First bring the vegetables, then throw out the bad ones, then cook, then arrange the plate.
@end

This explains a famous error. The nickname `bill` is made in step 3. WHERE is step 2, so it hasn't heard of it yet:

```run fails
SELECT item, quantity * price AS bill
FROM sales
WHERE bill > 80;
```

Write the sum again in WHERE, and all is well. ORDER BY comes after SELECT, so there the nickname works.

## Practice
::: try Show the two youngest customers, with their age.
```run
SELECT name, age
FROM customers
ORDER BY age, name
LIMIT 2;
```
:::
::: try Which sales have no rating? Show the newest first.
```run
SELECT id, sold_on, item
FROM sales
WHERE rating IS NULL
ORDER BY sold_on DESC;
```
Four people didn't rate us. That isn't zero stars. It's no answer.
:::
::: try Find the item with the most profit on one piece.
```run
SELECT name, price - cost AS profit
FROM items
ORDER BY profit DESC
LIMIT 1;
```
:::
