# SQL from Zero: Meet Your Data
> What data is, what a table is, what SQL does, and your very first question to a database. No coding experience needed.
part: First steps
---
## You already work with data
Have you ever looked at your bank passbook and thought, "Where did all my money go?" That's data analysis. You had rows of numbers, you had a question, and you went looking.

**Data** is just facts that someone wrote down. Who bought what, when, and for how much. **Data analytics** is asking those facts good questions, so people can decide what to do next.

You don't need maths beyond school. You don't need to know any programming. If you can read this sentence, you can learn SQL.

## Welcome to Chai Corner
For this whole course we'll help one small café. It's called Chai Corner, and this is the menu:

@art menu
{"items":[["chai","Masala Chai","₹20"],["coffee","Filter Coffee","₹40"],["cold","Cold Coffee","₹80"],["tea","Green Tea","₹35"],["samosa","Samosa","₹15"],["poha","Poha","₹30"],["cookie","Cookie","₹25"]]}
Seven things to eat and drink. They'll be with us till the last chapter.
@end

The owner writes down every sale. At the end of the month, the questions begin:

@art chat
{"items":[["boss","How much did we earn? What sells the most? Who are my regular customers?"],["you","I could count it by hand... but there are so many rows."],["sql","Ask me. I'll read every row and answer in a blink."]]}
That's your job from today. The owner asks, you ask SQL, and SQL answers.
@end

## A table is a neat sheet
If you've seen an Excel sheet, you've seen a table. Here's a piece of the café's sheet, called `sales`:

@art sheet
Every table you'll ever meet is made of just these parts.
@end

- A **row** is one thing that happened. Here, one sale.
- A **column** is one kind of fact. Every row has the same columns.
- A **cell** holds one value.
- **NULL** means the cell is empty. In sale 5 somebody bought a chai and left without telling their name.

That's all a table is. Rows go across, columns go down.

## Why not just use Excel?
Excel is lovely, and you should keep using it. It starts to struggle when:

- the file has lakhs of rows and takes a minute to open
- five people change the same file and nobody knows which copy is right
- you do the same twenty clicks every Monday morning

A **database** is a program that looks after tables. It stays fast with crores of rows, lets many people work together, and remembers your question, so next Monday is one click.

::: class
Excel is your kitchen at home. You can see everything and touch everything. A database is a big restaurant's kitchen. You don't walk in. You give your order at the counter, and the food comes out.
:::

## SQL is how you give the order
**SQL** is the language for talking to a database. Say it "S-Q-L" or "sequel", both are fine. A question written in SQL is called a **query**.

There are many database programs: MySQL, PostgreSQL, SQL Server, BigQuery. They all understand SQL, with small differences, like one language in different accents. Here we use **MySQL**, which is free.

## Your first query
Ready? This asks for the whole menu:

```run
SELECT * FROM items;
```

Read it aloud. It's nearly English:

@art sentence
{"items":[["SELECT","Show me"],["*","everything"],["FROM items","from the table called items"],[";","That's my whole question. Thank you!"]]}
You just read SQL. It wasn't so scary.
@end

Two columns you haven't met: `price` is what the customer pays, and `cost` is what the café spends to make it.

Now press **Run it yourself** under the query. It goes to a real MySQL with the café's tables ready. Change `items` to `sales` and run it again. You can't break anything, because the tables are made fresh each time.

::: remember
**SELECT only looks. It never changes the data.** So try things, make mistakes, and play. Nothing bad can happen.
:::

## How to use these notes
The chapters climb slowly. Each one needs only the ones before it.

1. **First steps:** look at data, pick rows, sort them.
2. **Answers from numbers:** totals, averages, groups, dates.
3. **More than one table:** joining tables together.
4. **Think like an analyst:** ranks, growth, customers, statistics.
5. **Behind the tables:** building and protecting them.
6. **At work:** Excel, Power BI, Python, a full project and interviews.

Read a little, run the query, change one thing, run it again. Twenty minutes a day is better than five hours on Sunday.

### A "stupid" question: if Excel can do it, why should I learn a new language?
Learn it for the day Excel can't. When the file has ten lakh rows, or when the data lives in a company's system, nobody hands you a sheet. They hand you a database, and it understands SQL.

## Check yourself
::: ask In the sales sheet, is "Masala Chai" a row, a column or a cell?
A cell. It's one value. The row is the whole sale, and the column is `item`.
:::
::: ask You run a SELECT on the company's real data and make a silly mistake. What have you damaged?
Nothing. SELECT only looks. At worst you get an error or an odd answer, and you try again.
:::
::: try Ask for everything in the table called customers.
```run
SELECT * FROM customers;
```
Same sentence, different table. Neha's area is NULL, because she never told us where she lives.
:::
