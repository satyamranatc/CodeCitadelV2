# Good Tables, Bad Tables
> Why one giant sheet goes wrong, how to split it into clean tables step by step, and why analysts sometimes join it all back.
part: Behind the tables
---
## One giant sheet
Many small shops start like this, with everything in one place:

| bill | customer | phone | items | prices |
|---|---|---|---|---|
| 1 | Asha | 98260 | Chai, Cookie | 20, 25 |
| 2 | Ravi | 98261 | Samosa | 15 |
| 3 | Asha | 98260 | Chai | 20 |

It looks handy. Live with it for a month, and three troubles arrive:

- **Changing hurts.** Asha gets a new phone. You must fix every row she's in. Miss one, and now she has two numbers. Which is true?
- **Adding hurts.** You want to put Green Tea on the menu. There's nowhere to write it until somebody buys one.
- **Removing hurts.** You delete Ravi's bill. The price of a samosa is gone too.

The cure has a long name, **normalization**, and a short idea:

### A "stupid" question: if splitting is so good, why not split everything?
Because each split has to be joined again later. Stop when each fact stands in *one* place. A separate table for "yes" and "no" helps nobody.

::: remember
**One fact, one place.** If one change in real life means changing many rows, split the table.
:::

## Step 1: one value in one cell
"Chai, Cookie" in one cell can't be counted or joined. Give each item its own row:

@art grids
{"items":[{"name":"before","head":["bill","items"],"rows":[["1","Chai, Cookie"],["2","Samosa"]],"off":[0]},{"name":"after","head":["bill","item"],"rows":[["1","Chai"],["1","Cookie"],["2","Samosa"]],"tone":[0,0,1]}],"arrows":["one thing in each cell"]}
Now SQL can count cookies. This step is called 1NF, the first normal form.
@end

If someone sends you a sheet with commas inside the cells, this is the first thing to fix.

## Step 2: give each thing its own table
Ask about every column: **what is this a fact about?**

- The phone is a fact about the *customer*, not about the bill.
- The price is a fact about the *item*, not about the customer.
- The date is a fact about the *bill*.

So there are three kinds of things, and each gets a table. Then use ids to connect them:

@art tables
Our own café again. Now you know why it was built this way.
@end

In books this is called **2NF** and **3NF**. People like to say it in one funny line: *every column must depend on the key, the whole key, and nothing but the key.* In plain words: each table talks about one thing only.

| Form | Plain meaning |
|---|---|
| 1NF | One value in each cell, no lists |
| 2NF | If the key is made of two columns, every fact needs both of them |
| 3NF | No column depends on another ordinary column |

An example for 3NF: a customer table with `area` and `pin_code`. The PIN depends on the area, and not on the person. So areas and PINs go in their own small table.

::: class
Your kitchen again. Masalas in the masala box, plates on the rack, vegetables in the fridge. You could keep it all in one big drawer. You'd find things for a week.
:::

## Three ways things connect
- **One to many:** one customer, many orders. The most common. Put the id on the "many" side.
- **Many to many:** one bill has many items, and one item is in many bills. It needs a small table in the middle, with one row for each pair.
- **One to one:** one person, one passport. Rare. Usually it can be one table.

## But analysts like big tables!
Here's something many notes don't tell you. Split tables are great for **saving** data. For **reading**, joining six tables each time is tiring and slow.

So companies keep two places:

@art compare
{"left":{"title":"The shop's database","sub":"Built for saving","points":["Many small tables","One fact in one place","Used by the app, all day"]},"right":{"title":"The data warehouse","sub":"Built for reading","points":["Fewer, wider tables","Some facts repeated on purpose","Used by analysts and dashboards"]}}
Our sales sheet was a tiny warehouse table, made from orders, customers and items.
@end

In a warehouse you'll meet the **star schema**: one big **fact table** in the middle with the things that happened (orders), and small **dimension tables** around it that describe them (customers, items, dates). Power BI loves this shape.

## Practice
::: ask A table has: order_id, customer_name, customer_city, item, item_price. Which tables would you make?
Three. **customers** (id, name, city), **items** (id, name, price) and **orders** (id, customer_id, item_id). Ask of each column, "Whose fact is this?"
:::
::: ask The price of chai goes up from ₹20 to ₹25. Should last month's orders now show ₹25?
No! Those people paid ₹20. So real shops also write the price **on the order**, as it was that day. It looks like a repeated fact, but it's a different one: "the price then" and "the price now".
:::
::: try Build the wide table again from the three small ones. Show five rows.
```run
SELECT o.id, o.ordered_on, c.name AS customer, c.area, i.name AS item, o.quantity * i.price AS bill
FROM orders o
JOIN items i          ON i.id = o.item_id
LEFT JOIN customers c ON c.id = o.customer_id
ORDER BY o.id
LIMIT 5;
```
LEFT JOIN for customers, so the sale without a name isn't lost.
:::
