# Joining Tables
part: Work with data
> Orders here, prices there. How to bring them together, and how not to lose or double anything on the way.
---
## Why the facts live apart
The café writes the price of chai in one place, the menu. An order only says "Masala Chai, 2". If the name of a dish changes, you change one row, not a million.

But for the bill you need both. So you **join** them by what they share.

```run
orders.select("id", "item", "quantity").show(3)
items.show(3)

(orders
    .join(items, on="item")
    .select("id", "item", "quantity", "price")
    .orderBy("id")
    .show(3))
```

::: class
Two lists at a school trip: one has roll number and name, the other roll number and bus. The roll number is on both, so you can say which name sits in which bus.
:::

## Who may come in? The kinds of join
Not every row finds a partner. Kinds of join only answer this one question: what happens to the lonely ones?

@art venn
{"items":[["inner","inner","Only pairs"],["left","left","All from the left"],["right","right","All from the right"],["full","full","Everybody"],["left_anti","leftonly","Left without a partner"]]}
Left is the table you begin with. Right is the one inside join( ).
@end

Let's see it with the customers. Two orders have no name, and one customer has never ordered.

```run
for how in ["inner", "left", "right", "full"]:
    print(how, orders.join(customers, on="customer", how=how).count())
```

- **inner**: 18. The two orders without a name are gone.
- **left**: 20. Every order stays, with empty fields where nobody was found.
- **right**: 19. Every customer stays, also Dev, who never ordered.
- **full**: 21. Nobody is lost.

::: mistake
Using `inner` without thinking, and the revenue in the report is suddenly too small. If you count money, start with the orders and use `left`. And always compare the number of rows before and after a join.
:::

## The two joins you'll love: anti and semi
"Which customers have never ordered?"

```run
customers.join(orders, on="customer", how="left_anti").show()
customers.join(orders, on="customer", how="left_semi").select("customer").orderBy("customer").show()
```

`left_anti` keeps those **without** a partner. `left_semi` keeps those **with** one, but adds no columns and never doubles a row.

## When rows multiply
A new menu arrives, and somebody entered the samosa twice:

```run
extra = spark.createDataFrame([("Samosa", "Snack", 18)], items.schema)
menu = items.union(extra)

print("before:", orders.count())
print("after: ", orders.join(menu, on="item").count())
menu.groupBy("item").count().filter("count > 1").show()
```

Three samosa orders each found two partners. Now you'd earn money that doesn't exist.

::: mistake
Not checking whether the key is unique. Before each join ask: is there exactly **one** row for each item on the right side? The last line above finds the culprit.
:::

## Different names, same column twice
If the key has another name on each side, write the condition yourself:

```run
menu = items.withColumnRenamed("item", "dish")
(orders
    .join(menu, orders.item == menu.dish)
    .drop("dish")
    .select("id", "item", "price")
    .orderBy("id")
    .show(3))
```

And if both tables have a column `price`? Then Spark asks which one you mean. Rename one of them *before* the join, that's the calmest way:

```run fails
double = sales.join(items, sales.item == items.item)
double.select("price").show()
```

## Small table, big table: broadcast
Normally both tables shuffle, so that the same items meet. But if one of them is tiny, there's a trick: give everybody a copy.

@art broadcast

The menu has 7 rows. Copying it costs nothing. Sending crores of orders through the network costs a lot.
@end

```python
from pyspark.sql.functions import broadcast
orders.join(broadcast(items), on="item")
```

Spark does this by itself for tables it knows to be under 10 MB. You write `broadcast` when you know better than Spark. More about it in chapter 13.

## Pocket card
| You want | `how=` |
|---|---|
| Only pairs | `"inner"`, the default |
| All my orders, whatever happens | `"left"` |
| Those without a partner | `"left_anti"` |
| Those with one, no extra columns | `"left_semi"` |
| Everybody | `"full"` |
| Put one table below the other | `a.unionByName(b)`, that's no join |

### A "stupid" question: why is a join so expensive?
Because rows that belong together lie on different computers, and first have to travel. If one table is small, send a copy to everybody. Then nobody has to travel. That's called *broadcast*.

## Check yourself
::: ask 100 orders, a left join, and 130 rows come out. What happened?
The right table has several rows for some keys. Find them with `groupBy(key).count().filter("count > 1")`.
:::
::: ask Do two empty keys match each other?
No. Empty means unknown, and unknown isn't equal to unknown. That's why the two orders without a name found nobody.
:::
::: ask Interview: what's a broadcast join, and when do you use it?
Spark sends a full copy of the small table to every executor. The big table stays where it is, so the shuffle disappears. For a large table with a small one, which fits into the memory of each executor.
:::
::: ask Interview: left_semi or inner join?
Semi only checks whether a partner exists. It returns only the left columns and never multiplies rows.
:::
::: try Which dish on the menu was never ordered?
`items.join(orders, on="item", how="left_anti").show()`. Poor green tea.
:::

::: remember
Ask two questions before every join: who may stay alone, and is the key unique? Count the rows afterwards.
:::
