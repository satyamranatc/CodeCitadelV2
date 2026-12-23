# Doing Many Things at Once
> Waiting without wasting time: async and await, threads, processes, and what the GIL really is.
---
## Waiting or working?
Your program is slow. Before you choose a tool, ask one question: is it **waiting**, or is it **working**?

- **Waiting**: for a website, a database, a file. The processor is doing nothing. This is called **I/O-bound**.
- **Working**: resizing photos, checking a million numbers. The processor is at full speed. This is **CPU-bound**.

@art family
{"items":[["asyncio","Waiting, on many things","One worker who never stands still","async, await"],["threading","Waiting, with ordinary code","Several workers sharing one kitchen","ThreadPoolExecutor"],["multiprocessing","Working hard","Several kitchens, each with its own worker","ProcessPoolExecutor"]]}
Waiting: asyncio or threads. Working: processes.
@end

::: class
One cook, three dishes. The rice needs ten minutes, the dal fifteen, the sabzi ten. A bad cook stands and watches the rice, then starts the dal. That's 35 minutes. A good cook puts all three on the stove and moves between them. That's 15 minutes, with the **same single cook**. That's async.
:::

## asyncio: the good cook
```run
import asyncio
import time

async def cook(dish, seconds):
    print("Start", dish)
    await asyncio.sleep(seconds)
    print("Ready", dish)
    return dish

async def main():
    start = time.perf_counter()
    done = await asyncio.gather(cook("rice", 0.2), cook("dal", 0.3), cook("sabzi", 0.1))
    print(done)
    print(f"About {time.perf_counter() - start:.1f} seconds")

asyncio.run(main())
```

One after the other, that would be 0.6 seconds. Together it's as long as the slowest one.

- `async def` makes a **coroutine**: a function that can pause.
- `await` says "I'm waiting now. Do something else meanwhile."
- `asyncio.gather` starts several and waits for all of them.
- `asyncio.run` starts the **event loop**, the manager who decides who goes next.

### Calling it isn't running it
```run
import asyncio

async def hello():
    return "Hi"

result = hello()
print(type(result).__name__)
print(asyncio.run(result))
```

Without `await`, you only hold a coroutine object. Nothing has happened yet.

::: mistake
Using `time.sleep(5)` or `requests.get()` inside an async function. They don't pause politely. They stop the **whole** event loop, and every other task waits. Use `await asyncio.sleep(5)` and an async library such as `httpx`.
:::

## Threads
If your code isn't async, such as an ordinary download function, threads help in the same way:

```run
from concurrent.futures import ThreadPoolExecutor
import time

def download(page):
    time.sleep(0.2)
    return f"page {page}"

start = time.perf_counter()
with ThreadPoolExecutor(max_workers=5) as pool:
    print(list(pool.map(download, range(1, 6))))
print(f"About {time.perf_counter() - start:.1f} seconds, not 1.0")
```

### The danger of sharing
Threads share the same memory. Two of them read a balance of 500 at the same moment, both add 100, and both write 600. One deposit is lost. This is a **race condition**.

A **lock** lets only one in at a time:

```run
from threading import Lock, Thread

balance = 0
lock = Lock()

def deposit():
    global balance
    for _ in range(10_000):
        with lock:
            balance += 1

threads = [Thread(target=deposit) for _ in range(4)]
for t in threads:
    t.start()
for t in threads:
    t.join()
print(balance)
```

::: class
One bathroom, four people in the hostel. The lock on the door isn't there to make it faster. It's there so that nothing terrible happens.
:::

## The GIL
CPython has a rule: only **one thread runs Python code at any moment**. The rule is kept by the **Global Interpreter Lock**. It makes Python's memory counting simple and safe.

What does that mean for you?

| Your program | Do threads help? | Why |
|---|---|---|
| Downloads 50 pages | Yes | A waiting thread lets go of the lock |
| Counts primes up to 10 million | No | They take turns, so it's no faster |

Since Python 3.13 there's also a special build without the GIL. The normal Python you install still has it.

## Processes: real teamwork
For hard work, start several Pythons. Each has its own memory and its own GIL, so they truly run at the same time, one on each core.

```python
from concurrent.futures import ProcessPoolExecutor

def count_primes(limit):
    return sum(all(n % i for i in range(2, int(n ** 0.5) + 1)) for n in range(2, limit))

if __name__ == "__main__":
    with ProcessPoolExecutor() as pool:
        print(list(pool.map(count_primes, [50_000, 60_000, 70_000, 80_000])))
```

The `if __name__ == "__main__":` line is needed here. Each new process imports your file, and without it they'd start processes for ever.

Processes cost more: each one takes time to start, and data has to be copied over to it. For tiny jobs they make things slower.

## Choosing
1. Is it fast enough already? Stop. Simple code is a feature.
2. Waiting on many things, with a library that supports async? Use **asyncio**.
3. Waiting, with ordinary code? Use **threads**.
4. Working hard? Use **processes**, or a library such as NumPy that does the work in C.

## Practice
::: try Run three tasks together, and don't let one failure spoil the others.
`return_exceptions=True` gives you the error as a result instead of stopping everything.
```run
import asyncio

async def job(n):
    await asyncio.sleep(0.01)
    if n == 2:
        raise ValueError("job 2 failed")
    return n * 10

async def main():
    for result in await asyncio.gather(job(1), job(2), job(3), return_exceptions=True):
        print(repr(result))

asyncio.run(main())
```
:::
::: try Give up on something that takes too long.
```run
import asyncio

async def main():
    try:
        await asyncio.wait_for(asyncio.sleep(5), timeout=0.1)
    except asyncio.TimeoutError:
        print("Too slow, moving on")

asyncio.run(main())
```
:::
::: ask What is the difference between concurrency and parallelism?
Concurrency is **dealing** with many things at once: one cook, three dishes. Parallelism is **doing** many things at once: three cooks. asyncio and threads give you concurrency. Processes give you parallelism.
:::

### A "stupid" question: why isn't it eight times faster with eight cores?
Because of the waiting for each other. Eight cooks in one kitchen don't make rice boil faster, and somebody has to hand out the onions. Only work that can be cut into independent pieces gains.

