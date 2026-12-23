# Making Spark Fast
part: The real job
> The job needs two hours. Where to look, what to change, and what everybody tries first and shouldn't.
---
## Look before you turn knobs
Most people first ask for a bigger cluster. That's like buying a faster car because you're standing in a traffic jam. First look *where* it's stuck.

@art flow
{"items":[["1. Read less","Fewer columns, fewer rows, Parquet and not CSV"],["2. Shuffle less","Filter before the join, broadcast small tables"],["3. Share fairly","No worker with ten times the work"],["4. Only then: more machines","It costs money every hour"]]}
In this order. The first two solve most of it.
@end

## Read the plan with explain
Spark tells you what it's going to do. Read it from the bottom to the top.

```run
sales.filter("price > 30").groupBy("item").count().explain()
```

You don't have to understand every word. Look for one: **Exchange**. That's the shuffle. Here there's one, because of the `groupBy`. And you see `HashAggregate` twice: every slice counts for itself first, then the small counts are added up.

| Word in the plan | Meaning |
|---|---|
| `Scan` | Reads. Look whether only the needed columns are there |
| `Filter` | Should stand as far down as possible |
| `Exchange` | Shuffle. The fewer, the better |
| `BroadcastHashJoin` | Join without shuffling the big table. Good |
| `SortMergeJoin` | Both tables shuffle. Needed when both are big |

## Broadcast: see it happen
```run
def join_kind(df):
    import contextlib, io
    text = io.StringIO()
    with contextlib.redirect_stdout(text):
        df.explain()
    return [w for w in ("BroadcastHashJoin", "SortMergeJoin") if w in text.getvalue()]

print("without a hint:", join_kind(orders.join(items, on="item")))
print("with broadcast:", join_kind(orders.join(F.broadcast(items), on="item")))
```

One word, and the shuffle of the big table is gone. Spark often does this by itself when it knows that a table is under 10 MB. Our little tables come from a Python list, so it can't know their size.

::: mistake
`broadcast` on a big table. Every worker now gets a full copy, the memory fills up, and the job dies. Only for tables that easily fit into memory, a few hundred MB at most.
:::

## Cache: only if you use it twice
Remember: Spark is lazy, and it also forgets. Two actions on the same DataFrame, and it does all the work twice.

```python
clean = raw.filter(...).join(...)
clean.cache()          # keep it, once it's been calculated
clean.count()          # the first action fills the cache
clean.groupBy("city").count().show()   # now it comes from memory
clean.unpersist()      # give the memory back
```

::: class
You need onions for three dishes. Cut them once and put them in a bowl. But if you need them for only one dish, the bowl is just one more thing to wash.
:::

::: mistake
`cache()` after every line, "to be safe". It fills the memory with things nobody reads a second time, and what's really needed gets pushed out.
:::

## One worker does everything: skew
199 tasks are done in five minutes, and one needs forty. That's **skew**. One key has far more rows than all the others.

@art timeline
{"max":40,"unit":"min","lanes":[{"name":"Task 1","note":"Bhopal","blocks":[["done",0,4,1]]},{"name":"Task 2","note":"Pune","blocks":[["done",0,5,1]]},{"name":"Task 3","note":"no city","blocks":[["still working",0,40,4]]}]}
Quick helpers can't finish a job that lies on one table. Very often the big key is the empty one.
@end

What helps:

1. **Look for it**: `df.groupBy("city").count().orderBy(F.desc("count")).show()`.
2. **Is it the empty key?** Take these rows out before the join. They'd find no partner anyway.
3. **Leave AQE on.** *Adaptive Query Execution* looks at the real sizes while the job runs. It cuts big partitions in joins and glues small ones together. It has been on by default since Spark 3.2.
4. **Salting**, if nothing else helps: add a random number to the big key, so that it falls into ten smaller piles, and add the ten results at the end.

## How many partitions?
Too few: the cores have nothing to do. Too many: thousands of tiny tasks, and Spark is busy with organising.

```run
print("now:", sales.rdd.getNumPartitions())
print("repartition(8):", sales.repartition(8).rdd.getNumPartitions())
print("coalesce(2):", sales.coalesce(2).rdd.getNumPartitions())
print("coalesce(8):", sales.coalesce(8).rdd.getNumPartitions())
```

@art compare
{"left":{"title":"repartition(n)","sub":"Shuffles everything new","points":["More or fewer partitions","All about the same size","Costs a shuffle"]},"right":{"title":"coalesce(n)","sub":"Puts neighbours together","points":["Only fewer, never more","Sizes can differ","No full shuffle"]}}
Before writing, coalesce makes a few good files out of many tiny ones.
@end

A good size for one partition is roughly 100 to 200 MB. So for 20 GB that's 100 to 200 partitions. After a shuffle Spark takes 200 at first (`spark.sql.shuffle.partitions`), and AQE makes fewer of them if they're small.

## The checklist
| Slow because | Change |
|---|---|
| It reads CSV | Store as Parquet once, then read that |
| It reads everything | `select` and `filter` right at the beginning |
| A small table shuffles | `F.broadcast(small)` |
| A UDF | A function from `F` |
| The same work twice | `cache()`, and `unpersist()` afterwards |
| One task never ends | Look for skew, start with the empty key |
| Thousands of tiny files | `coalesce` before writing, partition by fewer values |
| `collect()` in the middle | Leave the data with the workers |

### A "stupid" question: 199 tasks are done, and one runs for an hour. Why?
One of them got all the work. If half of your orders come from one city, that city lies on *one* computer. It's called skew, and more computers don't help. Sharing out better does.

## Check yourself
::: ask You filter after the join. Is that slow?
Often not, because Catalyst moves simple filters before the join by itself. But not through a UDF. So write it early anyway. It's also easier to read.
:::
::: ask The job dies with "out of memory" on the driver. First suspicion?
`collect()` or `toPandas()` on too much data, or a broadcast of a table that's too big.
:::
::: ask Interview: how do you optimise a slow Spark job?
Say the order. First the Spark UI: which stage, which task? Then the plan: how much is read, how many shuffles? Then read less, shuffle less, broadcast, fix skew, cache what's used twice. More machines come last.
:::
::: ask Interview: repartition or coalesce?
`repartition` makes a full shuffle, can go up and down, and gives even sizes. `coalesce` only goes down, without a full shuffle, but the sizes may be uneven.
:::
::: ask Interview: what does AQE do?
It improves the plan while the job is running, with real sizes: it joins small shuffle partitions, changes to a broadcast join if a table turns out small, and splits skewed partitions in joins.
:::
::: try Call explain() on chapter 9's "latest order" example. How many Exchanges, and why?
`partitionBy("customer")` in the window needs all rows of a customer in one place, so there's an Exchange. The final `orderBy` needs another one.
:::

::: remember
Read less, shuffle less, share fairly. A bigger cluster comes last.
:::
