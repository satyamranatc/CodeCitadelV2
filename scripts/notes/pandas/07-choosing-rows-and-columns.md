# Choosing Rows and Columns
part: Pandas
> Square brackets, loc, iloc and conditions: how to take exactly the part of a table you need.
---
"The blue book, from the second shelf." You've named a column and a row, and nobody had to turn over the whole library. That's all we want to be able to say to a table.

## Columns: by name
```run
sales[["item", "price", "quantity"]].head(3)
```

Two brackets, because you hand over a *list* of names. With one bracket and one name, you get a Series: `sales["item"]`.

@art compare
{"left":{"title":"sales[\"item\"]","sub":"A Series","points":["One column","Good for calculating and counting"]},"right":{"title":"sales[[\"item\"]]","sub":"A DataFrame","points":["A table with one column","Good for showing and joining"]}}
It looks like a typing mistake, but both are right. They only give you different things.
@end

## Rows: by a condition
Every question about rows is the same trick as the mask in NumPy. The condition says yes or no for each row, and only the yes rows stay.

```run
sales[sales["quantity"] >= 4]
```

More than one condition: `&` for and, `|` for or, `~` for not. Brackets around each.

```run
sales[(sales["pay_by"] == "UPI") & (sales["rating"] == 5)]
```

The handy ones:

```run
print(len(sales[sales["item"].isin(["Samosa", "Poha"])]))
print(len(sales[sales["price"].between(20, 40)]))
print(len(sales[sales["customer"].isna()]))
```

::: class
A condition is the person at the cinema door. Every row shows its ticket: yes, no, yes, yes. The door doesn't change anybody. It only decides who goes in.
:::

## The same in friendly words: query
```run
sales.query("pay_by == 'UPI' and quantity > 1 and item != 'Poha'")[["customer", "item", "quantity"]]
```

`query` reads almost like English, and needs no brackets. If you want to use a Python variable in it, put an `@` in front: `query("price > @limit")`.

## Rows and columns together: loc
`loc[rows, columns]` is the most important tool of the chapter. Rows left, columns right.

```run
sales.loc[sales["rating"] <= 3, ["customer", "item", "rating"]]
```

Read: "the rows where the rating is 3 or less, and of those only these three columns".

## loc or iloc?
@art compare
{"left":{"title":"loc","sub":"By name","points":["The label on the row","The end is included","df.loc[0:3] gives 4 rows"]},"right":{"title":"iloc","sub":"By position","points":["The place in the queue","The end is not included","df.iloc[0:3] gives 3 rows"]}}
loc calls you by your name. iloc says: the third one from the left.
@end

At the start both look the same, because the names are 0, 1, 2. After sorting, they aren't any more:

```run
by_price = sales.sort_values("price", ascending=False)
print("iloc[0]:", by_price.iloc[0]["item"])
print("loc[0]: ", by_price.loc[0]["item"])
```

`iloc[0]` is the first row in the new order. `loc[0]` is still the row with the name tag 0.

## Sorting, and the best few
```run
sales.sort_values(["price", "quantity"], ascending=[False, True]).head(4)
```

First by price, high to low. If the price is the same, by quantity, low to high. When you only want the top, `nlargest` is shorter:

```run
sales.nlargest(3, "quantity")[["customer", "item", "quantity"]]
```

## Name tags of your own
```run
prices = menu.set_index("item")["price"]
prices["Samosa"]
```

With `set_index`, a column becomes the name tag. Now you ask by name, as in a dictionary. `reset_index()` makes it a normal column again.

## Changing only some cells
```run
fixed = sales.copy()
fixed.loc[fixed["customer"].isna(), "customer"] = "Guest"
fixed["customer"].value_counts()
```

::: mistake
Choosing in two steps and then writing: `sales[sales["id"] == 5]["customer"] = "Guest"`. The first bracket makes a new small table, you write into that one, and it's thrown away. Since Pandas 3 this *never* changes the original. Always write in one step: `sales.loc[sales["id"] == 5, "customer"] = "Guest"`.
:::

## Pocket card
| You want | You write |
|---|---|
| One column | `df["a"]` |
| Some columns | `df[["a", "b"]]` |
| Rows by condition | `df[df["a"] > 5]` |
| And, or, not | `(x) & (y)`, `(x) \| (y)`, `~(x)` |
| One of these | `df["a"].isin([1, 2])` |
| Rows and columns | `df.loc[condition, ["a", "b"]]` |
| By position | `df.iloc[0]`, `df.iloc[:5, :2]` |
| Sort | `df.sort_values("a", ascending=False)` |
| The top 3 | `df.nlargest(3, "a")` |
| Without a column | `df.drop(columns="a")` |

### A "stupid" question: why & and not simply and?
`and` wants *one* yes or no. You have thousands, one for each row. `&` goes through them one by one. And it's pushy, so each condition needs its own brackets.

## Check yourself
::: ask What is wrong with sales[sales["price"] > 20 & sales["quantity"] > 1]?
The brackets are missing. `&` is stronger than `>`, so Python calculates `20 & sales["quantity"]` first. Write `(sales["price"] > 20) & (sales["quantity"] > 1)`.
:::
::: ask How do you get all orders that were *not* paid by cash?
`sales[sales["pay_by"] != "Cash"]`, or `sales[~(sales["pay_by"] == "Cash")]`.
:::
::: ask Interview: difference between loc and iloc?
`loc` chooses by label and includes the end of a slice. `iloc` chooses by integer position and leaves the end out, like normal Python slices.
:::
::: ask Interview: what is chained assignment, and why does it fail?
`df[...][...] = x` first makes a new object and then writes into it. With copy-on-write, the standard since Pandas 3, the original never changes. Use a single `df.loc[rows, column] = x`.
:::
::: try Asha's orders, only item and rating, best rating first.
`sales.loc[sales["customer"] == "Asha", ["item", "rating"]].sort_values("rating", ascending=False)`.
:::

::: remember
`loc[which rows, which columns]`. One bracket pair, one step, for reading and for writing.
:::
