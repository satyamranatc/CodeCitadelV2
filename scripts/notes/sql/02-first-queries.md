# Your First Questions
> Choosing columns, doing small sums, giving columns nice names, and reading error messages without fear.
part: First steps
---
## Ask only for what you need
Last time we asked for everything with `*`. But if the owner asks, "What are our prices?", they don't want the cost and the id too. So name the columns you want, with a comma between them:

```run
SELECT name, price
FROM items;
```

You decide the order. Write `price, name` and the price comes first.

::: class
`SELECT *` is telling the waiter "bring everything". Naming columns is ordering two samosas. You get your food sooner, and the table stays clean.
:::

## The shape of every question
Every query you write will follow the same shape. Today you need only the first two lines:

@art sentence
{"items":[["SELECT name, price","Which columns?"],["FROM items","Which table?"]]}
First what, then from where. More lines will join later, always in the same order.
@end

Some small rules, so you never worry about them again:

- Capital or small letters don't matter for SQL words. `select` works too. We write them in capitals because it's easier to read.
- New lines and spaces don't matter. Use them to make it pretty.
- End with a semicolon `;`. It's the full stop of SQL.
- Anything after `--` is a note for humans. SQL ignores it.

```run
-- This line is only for you. SQL doesn't read it.
select name from items;
```

## Let SQL do the sums
The owner wants to know the profit on each item. That's price minus cost. SQL is also a calculator:

```run
SELECT name, price, cost, price - cost
FROM items;
```

It did the sum for every row by itself. You use `+` to add, `-` to take away, `*` to multiply and `/` to divide.

## Give it a nice name
That last column is called `price - cost`. Ugly! Give it a better name with `AS`:

```run
SELECT name, price - cost AS profit
FROM items;
```

This nickname is called an **alias**. It lives only in this answer. The table itself hasn't changed.

Now a very useful one. How much was each bill? That's how many, times the price of one:

```run
SELECT item, quantity, price, quantity * price AS bill
FROM sales;
```

We'll use `quantity * price` again and again. It's the café's money.

## See each value only once
"What can people pay with?" If you ask for `pay_by`, you get twenty answers, many the same. `DISTINCT` shows each different value once:

```run
SELECT DISTINCT pay_by
FROM sales;
```

This is a lovely first question for any new data: "What different values live in this column?"

## A quick peek with LIMIT
A real table may have ten lakh rows. You don't want them all on your screen. `LIMIT` shows only a few:

```run
SELECT *
FROM sales
LIMIT 3;
```

### A "stupid" question: why does everyone write SELECT in capital letters?
Only for the eyes. `select` works just as well. Capitals show at one glance which words belong to SQL and which ones are yours. *Bas itna hi.*

::: remember
Meeting a new table? Always say hello first: `SELECT * FROM table_name LIMIT 5;`
:::

## Errors are not insults
Everyone gets errors, every day, even after twenty years. Let's make one on purpose. Here `price` is spelled wrong:

```run fails
SELECT name, prise FROM items;
```

Read it slowly. "Unknown column 'prise'." MySQL is saying, "I looked in items, and there's no column with that name." It even shows you the word. Fix the spelling and you're done.

Now a missing comma's cousin, one comma too many:

```run fails
SELECT name, price, FROM items;
```

This one is less friendly. "Error in your SQL syntax" means "I couldn't read your sentence". The trick is to look **just before** the words it shows you. It shows `FROM items`, so the problem is right before that: the extra comma.

| The message says | It usually means |
|---|---|
| Unknown column | The column name is spelled wrong, or text is missing its quotes |
| Table doesn't exist | The table name is spelled wrong |
| Error in your SQL syntax, near … | A comma, quote or bracket is missing just before that place |

::: mistake
Forgetting the comma between two columns. `SELECT name price FROM items` gives no error! SQL thinks `price` is a nickname for `name`, and you get one wrong column. If a column goes missing, look for a comma.
:::

## Practice
::: try Show each customer's name and area.
```run
SELECT name, area FROM customers;
```
:::
::: try If the owner raises every price by ₹5, what would the new menu look like? Call the new column new_price.
```run
SELECT name, price, price + 5 AS new_price
FROM items;
```
The real prices are safe. You only asked "what if?"
:::
::: try Which different items have been sold so far?
```run
SELECT DISTINCT item FROM sales;
```
Six items. But the menu has seven. Somebody is missing. Can you spot who? Keep it in mind, we'll catch it with a join later.
:::
