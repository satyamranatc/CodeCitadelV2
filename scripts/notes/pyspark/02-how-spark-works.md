# How Spark Works Inside
part: The idea
> The driver, the executors, partitions, and why Spark does nothing until you really ask.
---
## The people in the room
Spark has a boss, some workers, and someone who finds the workers.

@art cluster

Your Python program runs on the driver. The rows of the big table never have to pass through it.
@end

- The **driver** runs your program. It makes the plan and gives out the work.
- The **executors** are the workers. They hold the data and do the sums.
- The **cluster manager** finds free machines for them. On a real cluster that's *YARN* or *Kubernetes*.

::: class
A wedding kitchen. The head cook (driver) has the menu and says who does what. The cooks (executors) cut and fry. The contractor (cluster manager) sent the cooks. If the head cook tries to fry 5,000 puris alone, dinner is late. Remember this when we come to `collect()`.
:::

On your laptop all of this happens inside one computer. `local[4]` means: play cluster with four cores.

## Partitions: the slices
Spark never treats a big table as one piece. It cuts it into **partitions**. One **task** works on one partition, and one core does one task at a time.

```run
print("slices:", sales.rdd.getNumPartitions())

(sales
    .withColumn("slice", F.spark_partition_id())
    .groupBy("slice").count()
    .orderBy("slice")
    .show())
```

20 orders in 4 slices of 5. With four cores, all four are done at the same moment. With one core, one after the other.

@art timeline
{"max":80,"unit":"s","lanes":[{"name":"One core","note":"alone","blocks":[["slice 1",0,20,1],["slice 2",20,20,1],["slice 3",40,20,1],["slice 4",60,20,1]]},{"name":"Core 1","note":"four together","blocks":[["slice 1",0,20,2]]},{"name":"Core 2","note":"","blocks":[["slice 2",0,20,2]]},{"name":"Core 3","note":"","blocks":[["slice 3",0,20,2]]},{"name":"Core 4","note":"","blocks":[["slice 4",0,20,2]]}]}
An example with round numbers: 80 seconds of work, done in 20. In real life a little is lost for organising.
@end

## Lazy, and proud of it
This surprises everybody once. Look at what's printed, and what isn't:

```run
cheap = sales.filter(F.col("price") < 30)
names = cheap.select("item").distinct()
print("Two steps written down. Nothing has been read yet.")

print("Now I ask:", names.count(), "different cheap items")
```

There are two kinds of commands:

@art compare
{"left":{"title":"Transformation","sub":"\"Then do this\"","points":["select, filter, withColumn, groupBy, join","Only writes down a step","Comes back at once"]},"right":{"title":"Action","sub":"\"Now give me the answer\"","points":["show, count, collect, write","Starts the real work","Can take minutes"]}}
Transformations make the shopping list. The action goes to the market.
@end

Why so lazy? Because whoever knows the whole list can plan the trip well.

::: class
Your mother says: get milk. You go and come back. Then: get bread. You go again. Then: only if it's cheap. If she had said all three at once, one trip would have been enough. Spark waits for the full list.
:::

So Spark can skip columns nobody needs, and filter *before* the expensive steps. The part that does this thinking is called the **Catalyst optimizer**.

::: mistake
"My filter ran in 0.01 seconds, Spark is amazing!" It didn't run. It was only written down. The error in it, or the ten minutes of work, come later, at the first action.
:::

## Shuffle: the expensive step
To count orders by item, all the chai has to come to one place. But chai is spread over all slices. So the rows travel. This is a **shuffle**.

@art shuffle

Every line here is data that goes over the network. That's why grouping and joining cost more than filtering.
@end

| Narrow: every slice alone | Wide: rows must travel |
|---|---|
| `select`, `filter`, `withColumn` | `groupBy`, `distinct`, `orderBy`, most joins |
| Fast | Slow, needs network and disk |

## Job, stage, task
You'll meet these three words in the Spark UI, a page that shows what Spark is busy with.

@art nest
{"layers":[["Job","Started by an action, such as count()"],["Stage","The work between two shuffles"],["Task","One stage on one partition, on one core"]]}
An action starts jobs, shuffles cut them into stages, and partitions decide how many tasks there are.
@end

### And if a computer dies?
Then nothing dramatic happens. Spark knows the recipe of every slice: which file, which filter, which sum. This recipe is called the **lineage**. The lost slices are simply cooked again on another machine.

## Pocket card
| Word | In one line |
|---|---|
| **Driver** | Runs your program and makes the plan |
| **Executor** | Works on the slices |
| **Partition** | One slice of the table |
| **Transformation** | A step that's written down |
| **Action** | The moment when work starts |
| **Shuffle** | Rows travel, so that the same keys meet |
| **Lineage** | The recipe to make a lost slice again |

### A "stupid" question: why does nothing happen when I run my code?
Because you've only given the plan. Spark nods and waits. Only when you want to *see* something, with `show()` or `count()`, does it get up. *Aalsi nahi, samajhdaar hai.*

## Check yourself
::: ask filter, filter, select, show. How many actions?
One: `show`. The first three only write down what should be done.
:::
::: ask A table has 200 partitions, and your cluster has 50 cores. How many tasks run at once?
50. The other 150 wait until a core is free.
:::
::: ask Interview: why does Spark use lazy evaluation?
Because it can improve the whole plan before starting: read only the needed columns, filter early, and join narrow steps together into one stage.
:::
::: ask Interview: what is a shuffle, and what causes it?
Moving rows between partitions so that equal keys end up together. `groupBy`, `distinct`, `orderBy` and most joins cause it. It uses disk and network, so it's usually the slowest part of a job.
:::
::: ask Interview: how does Spark recover from a lost executor?
It uses the lineage. Only the lost partitions are computed again, on another executor.
:::
::: try Sort these into narrow and wide: withColumn, groupBy, filter, orderBy, select, distinct.
Narrow: `withColumn`, `filter`, `select`. Wide: `groupBy`, `orderBy`, `distinct`. Ask yourself each time: can a slice do this without knowing the others?
:::

::: remember
The driver plans, the executors work. Nothing happens before an action. A shuffle is what costs you time.
:::
