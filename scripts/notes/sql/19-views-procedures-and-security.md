# Saved Queries and Keeping Data Safe
> Saving a query as a view, a first look at procedures, who may see what, and treating people's private data with respect.
part: Behind the tables
---
## The same query every morning
The owner wants the daily report at 9. Will you type the same three joins every day? No. Save the query and give it a name. That's a **view**:

```run
CREATE VIEW daily_sales AS
SELECT o.ordered_on AS day,
       COUNT(*)                  AS orders_made,
       SUM(o.quantity * i.price) AS money
FROM orders o
JOIN items i ON i.id = o.item_id
GROUP BY o.ordered_on;

SELECT * FROM daily_sales ORDER BY money DESC LIMIT 3;
```

Now `daily_sales` works like a table. But it stores no rows. Each time you ask, it runs the saved query on today's data, so it's never old.

::: class
A view is a window in the kitchen wall. You don't have a copy of the food. You see whatever is being cooked right now, and only the part the window shows.
:::

Views help a team in three ways:

- **Less typing.** The hard joins are written once.
- **One truth.** Everyone means the same thing by "money". No more meetings with two different totals.
- **Privacy.** Show a view without phone numbers, and nobody needs to see the real table.

When you connect Power BI or Tableau to a database, you'll often connect it to views.

## Procedures: a button that does a job
A view answers a question. A **stored procedure** does a task, and you can give it a value, like choosing a month:

```sql
DELIMITER //
CREATE PROCEDURE month_report(IN which_month VARCHAR(7))
BEGIN
  SELECT item, SUM(quantity * price) AS money
  FROM sales
  WHERE DATE_FORMAT(sold_on, '%Y-%m') = which_month
  GROUP BY item
  ORDER BY money DESC;
END //
DELIMITER ;

CALL month_report('2026-02');
```

You don't need to write these as a beginner. It's enough to know that when you see `CALL something()`, somebody has made a button for you.

A **trigger** is similar, but it runs by itself, for example "whenever an order is added, reduce the stock". Good to know. Use with care, because nobody sees it working.

## Who may look, who may touch
Not everybody gets every key. The owner of the database gives permissions:

```sql
CREATE USER 'asha'@'%' IDENTIFIED BY 'a-long-secret-password';
GRANT SELECT ON my_cafe.daily_sales TO 'asha'@'%';
REVOKE SELECT ON my_cafe.daily_sales FROM 'asha'@'%';
```

`GRANT` gives a key, and `REVOKE` takes it back. Asha can look at the report, and can't change or delete anything. If your company gives you read-only access, don't feel small. It means you can play freely and break nothing.

## People trust you with their data
Behind each row is a person. An analyst sees salaries, addresses, health records. Some simple manners:

- **Take only what you need.** Counting customers by area? You don't need their names.
- **Don't send raw data around.** No customer list on WhatsApp or in a personal email. Share the summary.
- **Small groups can give someone away.** "Average salary of the 1 person in Accounts" isn't anonymous.
- **Never paste private company data into an AI tool or a website** unless your company allows it.

Here's a neat way to hide part of a phone number:

```run lone
SELECT CONCAT(REPEAT('X', 6), RIGHT('9826011111', 4)) AS hidden_phone;
```

In India, the Digital Personal Data Protection Act is about exactly this: people have rights over their own data.

## One attack you should know
Suppose a website takes whatever you type and glues it into a query. A clever person types a piece of SQL in the name box, and the database runs it! This is **SQL injection**. The cure is to keep the question and the value apart. You'll see how in the next chapter, with Python.

## Practice
::: try Make a view with each customer's number of orders and money spent. Then show the top two.
```run
CREATE VIEW customer_summary AS
SELECT customer, COUNT(*) AS orders_made, SUM(quantity * price) AS spent
FROM sales
WHERE customer IS NOT NULL
GROUP BY customer;

SELECT * FROM customer_summary ORDER BY spent DESC, customer LIMIT 2;
```
:::
::: ask A new sale is added to orders at 10:05. You open the view at 10:06. Is the sale there?
Yes. A view keeps the question, not the answer.
:::

### A "stupid" question: does a view take up space?
No, only the sentence is saved, not the answer. Each time you open the view, the question is asked again. That's why it's always fresh, and also why it isn't faster.

