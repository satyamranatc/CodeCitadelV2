# Streaming: Data That Never Ends
part: The real job
> Orders keep coming all day. How the same code answers while they arrive, and never counts one twice.
---
## Batch and stream
So far you waited until the day was over and then counted. That's **batch**. But the kitchen wants to know *now* how many samosas are open.

@art compare
{"left":{"title":"Batch","sub":"The evening count","points":["The data is complete","Runs once, then it's finished","Reports, invoices, training a model"]},"right":{"title":"Streaming","sub":"The counter at the door","points":["Data keeps arriving","Runs all the time","Alarms, live dashboards, fraud"]}}
If the answer may wait until tomorrow, take batch. It's simpler and cheaper.
@end

## The trick: a table that grows
Spark's idea is wonderfully simple. A stream is just a table to which rows are added all the time. You write the same `groupBy` as always, and Spark keeps the answer up to date.

@art grids
{"items":[{"name":"10:00","head":["item","count"],"rows":[["Samosa","2"]]},{"name":"10:01","head":["item","count"],"rows":[["Samosa","3"],["Poha","1"]],"on":[0,1]}],"arrows":["two new orders"]}
Only the new orders are read. The old count is remembered.
@end

This is called **Structured Streaming**. Inside, Spark takes what has arrived, works through it as a small batch, and looks again. These are **micro-batches**.

::: class
A postman doesn't run for every single letter. He collects for some minutes and goes with a small bag. That's nearly at once, and far less running.
:::

## Try it with a folder
You don't need any special server. Every new file in a folder is news. The first file, and the second one that arrives later:

```text file=inbox/1.csv
1,Samosa,2
2,Poha,1
3,Samosa,1
```

```run
def catch_up():
    inbox = spark.readStream.schema("id int, item string, quantity int").csv("inbox")
    job = (inbox.writeStream
        .option("checkpointLocation", "checkpoint")
        .trigger(availableNow=True)
        .format("parquet").start("kitchen"))
    job.awaitTermination()
    spark.read.parquet("kitchen").groupBy("item").agg(F.sum("quantity").alias("open")).orderBy("item").show()

catch_up()

with open("inbox/2.csv", "w") as f:      # a new file arrives
    f.write("4,Samosa,5\n")
catch_up()
```

Look at the samosas: 3, then 8. The second time Spark read **only** the new file. How did it know?

## The checkpoint: Spark's notebook
In the folder `checkpoint` Spark writes down what it has already done. If the computer crashes and starts again, it looks there and goes on at the right place. No order is lost, and none is counted twice.

::: mistake
Deleting the checkpoint "to clean up". Spark forgets everything and reads all files again from the beginning. Each stream has its own checkpoint folder, and you never share it between two.
:::

## How often should it look?
| Trigger | Meaning |
|---|---|
| nothing written | The next small batch as soon as the last is done |
| `processingTime="1 minute"` | Once every minute |
| `availableNow=True` | Take everything that's there, then stop |

The last one is worth gold. You write a stream, but start it only once each night. You get "only what's new" for free, and you don't pay for a computer that waits all day.

## Counting by time, and guests who come late
"How many orders in every ten minutes?" For that you use a time window. But the phone of a waiter was offline, and his order arrives twenty minutes late. How long do you wait?

You decide that with a **watermark**:

```python
(orders
    .withWatermark("ordered_at", "30 minutes")
    .groupBy(F.window("ordered_at", "10 minutes"), "item")
    .count())
```

It says: I accept orders that are up to 30 minutes late. After that the window is closed, and Spark may forget it. Without a watermark it would have to remember everything forever, and one day the memory is full.

::: class
The bus to the school trip leaves at 8, but waits until 8:15 for those who are late. Then the door closes. Without a last time it would still be standing there.
:::

## Where streams come from in real life
Mostly from **Kafka**: a kind of conveyor belt for messages. Apps put events on it, and Spark takes them off.

```python
events = (spark.readStream
    .format("kafka")
    .option("kafka.bootstrap.servers", "kafka:9092")
    .option("subscribe", "orders")
    .load())
```

This needs the extra package `spark-sql-kafka`, and a Kafka server. The rest is the same as with the folder.

## Pocket card
| Word | In one line |
|---|---|
| **Micro-batch** | A small bag of new rows |
| **Checkpoint** | Spark's notebook: what's already done |
| **Trigger** | How often it looks |
| **Watermark** | How long you wait for late rows |
| **Kafka** | The conveyor belt where events lie |

| `outputMode` | What's written |
|---|---|
| `append` | Only new rows, the default |
| `update` | Rows that changed |
| `complete` | The whole result, every time |

### A "stupid" question: does streaming mean everything is live to the second?
Mostly it's many small batches quickly one after another. For "samosas are running out", every ten seconds is enough. Real time to the millisecond costs a lot, and hardly anybody needs it.

## Check yourself
::: ask read or readStream: what else changes in the code?
Surprisingly little. `writeStream` instead of `write`, a checkpoint, a trigger, and `start()`. select, filter and groupBy stay the same.
:::
::: ask Why must you give the schema when streaming from files?
Because Spark can't look at files that haven't arrived yet. It has to know beforehand what they'll look like.
:::
::: ask Interview: what does "exactly once" mean?
Each row changes the result once, even after a crash. Spark reaches it with the checkpoint, a source that can be read again, and a target that doesn't store the same batch twice.
:::
::: ask Interview: what is a watermark for?
It limits how late data may come. Spark can then finish old windows and throw their state away. Data later than that may be dropped.
:::
::: try Put a third file into inbox and call catch_up() once more. Then call it again without a new file.
The second time nothing changes. Spark looks into its notebook and sees: all done.
:::

::: remember
A stream is a table that grows. The checkpoint remembers, the watermark decides how long to wait. And first ask whether batch is enough.
:::
