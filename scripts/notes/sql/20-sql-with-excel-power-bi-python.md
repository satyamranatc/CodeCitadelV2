# SQL with Excel, Power BI and Python
> How SQL fits with the other tools of a data analyst and a data scientist, and which tool to use when.
part: At work
---
In a wedding house nobody does everything. One brings the vegetables, one cooks, one serves. Whoever tries to do all three will serve cold food at midnight. Your data has such a team too.

## SQL is one friend in a group
Nobody works with SQL alone. In a normal week, an analyst's data travels like this:

@art flow
{"items":[["SQL","Get the right rows and totals out of the database"],["Excel or Python","Check, explore and calculate more"],["Power BI or Tableau","Turn it into charts that update themselves"],["You","Explain what it means and what to do"]]}
Data comes in at the top, and a decision comes out at the bottom. The last step is still a person.
@end

| Tool | It's best at | It struggles with |
|---|---|---|
| **SQL** | Big tables, joining, totals | Charts |
| **Excel** | Quick looks, small data, sharing | Lakhs of rows, repeating work |
| **Power BI** | Dashboards for the whole office | Messy data that nobody has prepared |
| **Python** | Statistics, machine learning, automation | Being easy on day one |

## You knew SQL before you began
If you've used Excel, you've done all of this already:

| In Excel | In SQL |
|---|---|
| Hide columns | `SELECT name, price` |
| Filter | `WHERE` |
| Sort | `ORDER BY` |
| Remove duplicates | `DISTINCT` |
| IF | `CASE WHEN` |
| VLOOKUP or XLOOKUP | `JOIN` |
| Pivot table | `GROUP BY` |
| SUMIFS | `SUM` with `WHERE` or `CASE` |

## Let the database do the heavy work
### A "stupid" question: which of them do I learn first?
SQL, then the tool your company uses, then Python. Because all the others ask for data, and the data lies behind SQL.

::: remember
**Make it small in SQL, then make it beautiful elsewhere.** Don't bring a crore rows to your laptop to add them up. Add them up in SQL, and bring twelve numbers.
:::

A good summary table for a chart looks like this: one row for each month and category. Ready for Excel, Power BI or Python:

```run
SELECT DATE_FORMAT(sold_on, '%Y-%m') AS month, category,
       COUNT(*) AS bills, SUM(quantity * price) AS money
FROM sales
GROUP BY month, category
ORDER BY month, category;
```

## Power BI
1. Open **Get data** and choose **MySQL database**. You may be asked to install a small connector first.
2. Type the server and the database name.
3. Pick your tables. Better still, pick a **view** that you made.
4. Power BI shows the same arrows between tables that you've drawn with foreign keys.

Formulas in Power BI are written in another language, DAX. Once you know GROUP BY and joins, it feels familiar. Our Power BI DAX notes teach it from the beginning.

## Python and pandas
In a Jupyter notebook, five lines bring an answer from the database into Python:

```python
import pandas as pd
from sqlalchemy import create_engine

engine = create_engine("mysql+pymysql://user:password@localhost/my_cafe")
sales = pd.read_sql("SELECT * FROM sales", engine)
print(sales.head())
```

`sales` is now a pandas **DataFrame**, which is Python's word for a table. And look how close the two languages are:

| The question | SQL | pandas |
|---|---|---|
| First 5 rows | `LIMIT 5` | `sales.head()` |
| Only UPI | `WHERE pay_by = 'UPI'` | `sales[sales.pay_by == "UPI"]` |
| Sort | `ORDER BY price` | `sales.sort_values("price")` |
| Pieces per item | `GROUP BY item` | `sales.groupby("item").quantity.sum()` |
| Join | `JOIN ... ON` | `orders.merge(items, ...)` |

When the value comes from a person, don't glue it into the text. Leave a blank, and hand the value over separately. That's the cure for SQL injection:

```python
from sqlalchemy import text

question = text("SELECT * FROM sales WHERE customer = :who")
asha = pd.read_sql(question, engine, params={"who": "Asha"})
```

::: mistake
Writing the real password in your notebook and then sharing it or putting it on GitHub. Keep it in a separate settings file that you don't share.
:::

## Where does machine learning fit?
A data scientist's project usually goes like this:

1. A clear question: "Who won't come back next month?"
2. **SQL** makes one row for each customer, with the facts that may help. You did that in the statistics chapter.
3. **Python** trains a model on past customers.
4. The model is tested on customers it has **never seen**. Otherwise it's like an exam with the answers already given.
5. The answers go back into a table, and a dashboard shows them.

A lot of that time goes into steps 1 and 2. Good SQL makes a good data scientist.

## Can't AI write the SQL for me?
It can, and you should let it help. But ask it, "Who's our best customer?" and it won't know that you mean visits and not only money. It may forget the customers without names. It may count Asha four times.

Somebody must know enough to say, "Wait, that total looks wrong." That's you. Try this with any AI answer: run it on a small table where you already know the result.

## Practice
::: ask The table has 3 crore sales. Your boss wants a chart of money per month for this year. Which tool does what?
SQL filters this year and groups by month, so 12 rows come out. Excel or Power BI draws the chart. Nobody should export 3 crore rows.
:::
::: try Make a table for a heat map: one row for each weekday, with one column for drinks and one for snacks.
```run
SELECT DAYNAME(sold_on) AS day_name,
       SUM(CASE WHEN category = 'Drink' THEN quantity * price ELSE 0 END) AS drinks,
       SUM(CASE WHEN category = 'Snack' THEN quantity * price ELSE 0 END) AS snacks
FROM sales
GROUP BY DAYNAME(sold_on), WEEKDAY(sold_on)
ORDER BY WEEKDAY(sold_on);
```
:::
