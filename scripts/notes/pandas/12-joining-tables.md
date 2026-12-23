# Joining Tables
part: Pandas
> One table knows the order, another knows the category. merge brings them together, and shows you who was left alone.
---
## Why data lives in pieces
The category of a samosa is written down once, in `menu`, and not again in every order. If it changes, you change one cell. But for the question "drinks or snacks?" you need both tables side by side.

```run
full = sales.merge(menu[["item", "category"]], on="item")
full[["id", "item", "category", "price", "quantity"]].head(4)
```

`on="item"` is the **key**: the column that both tables have in common.

```run more
(full["price"] * full["quantity"]).groupby(full["category"]).sum()
```

::: class
Two class registers. One has roll number and name, the other roll number and marks. You put your finger on roll number 7 in both, and read across. That finger is the key.
:::

## Who may stay? Four kinds of join
Sana has ordered, but isn't in `people`. Dev is in `people`, but never ordered. What happens to them?

```run
spent = sales.groupby("customer", as_index=False)["quantity"].sum()
for how in ["inner", "left", "right", "outer"]:
    print(f"{how:6}", len(spent.merge(people, on="customer", how=how)), "rows")
```

@art venn
{"items":[["inner","inner","In both"],["outer","full","Everybody"],["left minus right","leftonly","Only in the first"]]}
Sana is only in the left circle, Dev only in the right one. The kind of join decides whether they're in the picture.
@end

| Kind | Who stays | Use it for |
|---|---|---|
| `inner` | Only those with a partner. The default | When both sides are needed |
| `left` | Everyone on the left | The normal case: my table plus some details |
| `right` | Everyone on the right | Rare. Swap the tables instead |
| `outer` | Everyone | Comparing two lists |

```run more
spent.merge(people, on="customer", how="left")
```

Sana stays, and `area` and `age` are `NaN`, because nobody knows them.

## Who has no partner?
```run more
both = spent.merge(people, on="customer", how="outer", indicator=True)
both[both["_merge"] != "both"]
```

`indicator=True` adds a column that says where each row came from. This is the quickest way to find what's missing.

## The trap that doubles your money
In `menu2`, someone has typed the samosa twice:

```run
menu2 = pd.concat([menu, menu[menu["item"] == "Samosa"]])
sales["total"] = sales["price"] * sales["quantity"]
wrong = sales.merge(menu2[["item", "category"]], on="item")
print("rows: ", len(sales), "->", len(wrong))
print("money:", sales["total"].sum(), "->", wrong["total"].sum())
```

Each samosa order found two partners, and appears twice. No error, no warning, only a report with too much money in it.

@art match
{"left":["sales",["12  Samosa","18  Poha"]],"right":["menu2",["Samosa, Snack","Samosa, Snack","Poha, Snack"]],"links":[[0,0],[0,1],[1,2]],"keep":"inner"}
One row on the left, two partners on the right: two rows in the result.
@end

Pandas watches out for you, if you ask it to:

```run fails
menu2 = pd.concat([menu, menu[menu["item"] == "Samosa"]])
sales.merge(menu2, on="item", validate="many_to_one")
```

::: mistake
Joining without counting the rows before and after. Make it a habit: `len(df)` before, `len(df)` after. With a left join on a clean table, the number must stay the same.
:::

## When the names are different
```run
staff = pd.DataFrame({"name": ["Asha", "Meera"], "since": [2021, 2024]})
people.merge(staff, left_on="customer", right_on="name", how="inner").drop(columns="name")
```

And if both tables have a column with the same name that isn't the key, Pandas calls them `price_x` and `price_y`. You can choose better names: `suffixes=("_order", "_menu")`.

## Under each other: concat
`merge` puts tables side by side. `concat` stacks them, for example twelve monthly files:

```run
january = sales[sales["day"].dt.month == 1]
february = sales[sales["day"].dt.month == 2]
both = pd.concat([january, february], ignore_index=True)
print(len(january), "+", len(february), "=", len(both))
```

A whole folder at once:

```python
from pathlib import Path
files = sorted(Path("reports").glob("*.csv"))
year = pd.concat([pd.read_csv(f) for f in files], ignore_index=True)
```

@art compare
{"left":{"title":"merge","sub":"Side by side","points":["More columns","Needs a key"]},"right":{"title":"concat","sub":"Under each other","points":["More rows","Needs the same columns"]}}
More facts about the same things: merge. More things of the same kind: concat.
@end

## Pocket card
| You want | You write |
|---|---|
| Add details | `a.merge(b, on="id", how="left")` |
| Different names | `left_on="cid", right_on="id"` |
| Two keys | `on=["city", "month"]` |
| Who has no partner? | `how="outer", indicator=True` |
| Protect yourself | `validate="many_to_one"` |
| Stack | `pd.concat([a, b], ignore_index=True)` |

### A "stupid" question: after the merge I have more rows than before. How can that be?
One key was there twice on the other side. So each partner danced twice. Check it beforehand with `validate="many_to_one"`, then pandas shouts instead of keeping quiet.

## Check yourself
::: ask You have 500 orders and join the customers with how="left". Now there are 530 rows. Why?
Some customers are in the customer table more than once, so their orders were doubled. Look at `customers["id"].duplicated().sum()`.
:::
::: ask Which join finds customers who have never ordered?
`people.merge(sales, on="customer", how="left", indicator=True)`, then keep the rows with `_merge == "left_only"`.
:::
::: ask Interview: merge, join and concat?
`merge` joins on columns, as in SQL. `join` does the same on the index, and is shorter for that. `concat` puts objects under or next to each other without looking for keys.
:::
::: ask Interview: a merge gives almost no rows, though both tables have the same ids. What do you check?
The types (`"7"` is not `7`) and hidden spaces. `a["id"].dtype` and `b["id"].dtype` first, then `.str.strip()`.
:::
::: try From which area comes the most money?
Join `sales` with `people`, group by `area` with `dropna=False`, and add up the totals. Who hides behind `NaN`?
:::

::: remember
`merge` for more columns, `concat` for more rows. Count the rows before and after, every single time.
:::
