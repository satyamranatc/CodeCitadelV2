# Thread Pools, Futures and Virtual Threads
> Hiring a fixed team instead of one person per job, getting results back, joining several slow calls, and the new light threads of Java 21.
---
## Don't hire a new person for each parcel
Making a thread takes time and memory. With `new Thread` for every request, one busy evening makes ten thousand of them, and the server falls over.

A **thread pool** is a fixed team. Jobs wait in a queue, and whoever is free takes the next one.

@art graph
{"nodes":["Jobs arrive","Queue","Worker 1","Worker 2","Worker 3"],"links":[[0,1,"submit"],[1,2,""],[1,3,""],[1,4,""]]}
Four jobs, three workers: the fourth waits a moment, and nothing breaks.
@end

```run
import java.util.concurrent.*;

try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
    for (int i = 1; i <= 4; i++) {
        int n = i;
        pool.submit(() -> { Thread.sleep(50 * n); System.out.println("job " + n + " done"); return null; });
    }
    System.out.println("all handed in");
}
System.out.println("all finished");
```

You hand in jobs and go on. Since Java 19 a pool can stand in `try (...)`: at the end it waits for all the jobs and closes itself. Before that you had to call `shutdown()`, and forgetting it meant that the program never ended.

::: class
The bank with three counters. You take a number. It doesn't matter to you who serves you. And the bank doesn't hire anyone just because you walked in.
:::

### How many?
| Work | Rough size |
|---|---|
| Calculating | as many as there are processor cores |
| Waiting for other systems | more, often 10 to 50 for each core. Measure it |

And the queue should have a limit too. An endless queue hides the problem until the memory is full:

```java
new ThreadPoolExecutor(5, 10, 60, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(100),                      // at most 100 wait
    new ThreadPoolExecutor.CallerRunsPolicy());         // full? then do it yourself
```

::: ask 5 normal, 10 at most, a queue of 100. When is the sixth thread made?
Only when the queue is *full*. First the 5 work, then up to 100 wait, then new ones are hired up to 10, and after that the last line decides. Nearly everyone gets this wrong in interviews.
:::

## Getting a result back
A `Runnable` returns nothing. A `Callable` returns a value. You get a **Future**, a receipt for a result that comes later:

```run
import java.util.concurrent.*;

try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
    Future<Integer> fees = pool.submit(() -> { Thread.sleep(100); return 12000; });
    System.out.println("ready already? " + fees.isDone());
    System.out.println("fees: " + fees.get());

    Future<Integer> bad = pool.submit(() -> Integer.parseInt("oops"));
    try { bad.get(); } catch (ExecutionException e) { System.out.println("cause: " + e.getCause().getMessage()); }
}
```

`get()` waits until the result is there. An exception in the thread comes out at `get()`, wrapped in an `ExecutionException`. If you never call `get()`, you never hear about it.

## CompletableFuture: a plan for later
A dashboard needs the profile, the marks and the fees. Each comes from somewhere else and takes 200 ms. One after another that's 600.

```run
import java.util.concurrent.*;

static <T> T slow(T value) { try { Thread.sleep(200); } catch (InterruptedException e) { } return value; }

try (ExecutorService pool = Executors.newFixedThreadPool(3)) {
    long t0 = System.nanoTime();
    var name  = CompletableFuture.supplyAsync(() -> slow("Asha"), pool);
    var marks = CompletableFuture.supplyAsync(() -> slow(82), pool);
    var fees  = CompletableFuture.supplyAsync(() -> slow(4000), pool).thenApply(f -> f == 0 ? "paid" : "₹" + f + " due");

    CompletableFuture.allOf(name, marks, fees).join();
    System.out.println(name.join() + ", " + marks.join() + " marks, " + fees.join());
    System.out.printf("about %.1f seconds%n", (System.nanoTime() - t0) / 1e9);
}
```

@art lanes
{"lanes":[{"name":"name","parts":[[0,60,"waits for the profile service","wait"]]},{"name":"marks","parts":[[0,60,"waits for the marks","wait"]]},{"name":"fees","parts":[[0,60,"waits for the fees","wait"],[60,72,"text","run"]]},{"name":"you","parts":[[0,74,"join: waiting for all three","soft"],[74,100,"answer"]]}]}
It takes as long as the slowest one, not as long as all together.
@end

| Method | Like | Does |
|---|---|---|
| `thenApply(f)` | `map` | changes the result |
| `thenCompose(f)` | `flatMap` | starts another future with it |
| `thenCombine(other, f)` | | joins two results |
| `thenAccept(c)` | `forEach` | uses it |
| `exceptionally(f)` | `catch` | a replacement when something fails |
| `orTimeout(2, SECONDS)` | | gives up after a while |

```run
import java.util.concurrent.*;

String weather = CompletableFuture.supplyAsync(() -> { if (true) throw new IllegalStateException("service is down"); return "sunny"; })
    .orTimeout(2, TimeUnit.SECONDS)
    .exceptionally(e -> "unknown")
    .join();
System.out.println("Weather: " + weather);
```

The page should still open when only the weather is missing.

::: mistake
`supplyAsync(job)` without your own pool for slow calls. Then it uses the **common pool**, a small team that the whole program shares. A few slow calls, and everything else stands still.
:::

## Virtual threads: very light ones
A normal thread belongs to the operating system and is heavy. Java 21 brought threads that Java manages itself. When one waits, Java puts it aside and lets the real thread do something else.

@art compare
{"left":{"title":"Platform thread","sub":"A taxi with a driver","points":["Heavy, so there are hundreds","When it waits, the driver waits too","Keep them in a pool"]},"right":{"title":"Virtual thread","sub":"A passenger with a ticket","points":["Very light, there may be a million","While it waits, the taxi drives others","Never pool them, make a new one each time"]}}
Good for waiting. For heavy calculating they bring nothing.
@end

```run
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

AtomicInteger done = new AtomicInteger();
long t0 = System.nanoTime();
try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 0; i < 5_000; i++) pool.submit(() -> { Thread.sleep(300); return done.incrementAndGet(); });
}
double s = (System.nanoTime() - t0) / 1e9;
System.out.println(done.get() + " jobs of 0.3 seconds each, finished in under 3 seconds: " + (s < 3));
```

One after another, that would be 25 minutes.

In Spring Boot it's one line in `application.properties`: `spring.threads.virtual.enabled=true`. Then every request gets a virtual thread, and your code stays simple and reads from top to bottom.

But the database doesn't grow with it. If your connection pool has 10 connections, then 10 can ask and the other 4,990 wait in line. You have moved the queue, not removed it.

## Jobs by the clock
```run
import java.util.concurrent.*;

var clock = Executors.newScheduledThreadPool(1);
CountDownLatch three = new CountDownLatch(3);
clock.scheduleAtFixedRate(() -> { System.out.println("checking fees"); three.countDown(); }, 0, 50, TimeUnit.MILLISECONDS);
three.await();
clock.shutdownNow();
System.out.println("enough");
```

A `CountDownLatch` counts down, and `await()` waits for zero. Its friends: a `Semaphore` lets only so many in at the same time, and a `CyclicBarrier` waits until all have arrived.

## The same in Spring
| In Java | In Spring |
|---|---|
| `pool.submit(job)` | `@Async` over a method |
| `scheduleAtFixedRate` | `@Scheduled(cron = "0 0 9 * * *")` |
| Building a pool | a `ThreadPoolTaskExecutor` bean, or virtual threads |

Two traps with `@Async`. It does nothing when you call the method from *inside the same class* (chapter 19 shows why). And the work is lost when the server restarts, so don't use it for payments.

@art graph
{"nodes":["What kind of work?","Waits a lot","Calculates","Must not get lost","Virtual threads","Pool with one thread for each core","A queue in the database or Kafka"],"links":[[0,1,""],[0,2,""],[0,3,""],[1,4,""],[2,5,""],[3,6,""]]}
Three questions are enough to choose.
@end

### A "stupid" question: virtual threads are so light, do I still need pools?
For tasks that mostly wait: no, start one for each. For heavy calculating: yes, there are only as many cores as there are. And your database still has only ten connections, however many threads you start.

## Check yourself
::: ask Why a pool and not a new thread each time?
Threads cost time and memory. A pool uses them again, and limits how many there are, so that the server slows down instead of falling over.
:::
::: ask What's the difference between `thenApply` and `thenCompose`?
`thenApply` takes a plain function. If that function itself returns a future, you would get a future in a future, and `thenCompose` makes one out of it. Like `map` and `flatMap`.
:::
::: ask Should you pool virtual threads?
No. They cost almost nothing. Make one per job. If you need a limit, for example for the database, use a `Semaphore`.
:::
::: try Fetch five "web pages" at once (each sleeps 200 ms), with a limit of two at the same time.
Virtual threads plus `new Semaphore(2)`: `acquire()` before the work, `release()` in `finally`. It should take about 0.6 seconds.
:::

::: remember
Never `new Thread` for each job. Waiting: virtual threads. Calculating: a small pool. Give everything a time limit.
:::
