# Threads
> Doing several things at once: what a thread is, start, join and sleep, the life of a thread, how to stop one politely, and why every web server needs them.
---
## One waiter, forty tables
A restaurant with one waiter. He takes an order, walks to the kitchen, and *stands there* until the food is ready. Thirty-nine tables wait. That's a program with one thread.

A web server has the same problem. Most of the time a request isn't working at all, it's waiting for the database. So the server has many waiters, and each request gets one of them.

@art lanes
{"lanes":[{"name":"One thread","parts":[[0,12,"Asha"],[12,40,"waits for DB","wait"],[40,52,"Ravi","soft"],[52,80,"waits for DB","wait"],[80,92,"Neha"]]},{"name":"Thread 1","parts":[[0,12,"Asha"],[12,40,"waits for DB","wait"]]},{"name":"Thread 2","parts":[[4,16,"Ravi","soft"],[16,44,"waits for DB","wait"]]},{"name":"Thread 3","parts":[[8,20,"Neha"],[20,48,"waits for DB","wait"]]}]}
With three threads, everyone is served in about the time of one.
@end

Tomcat, the server inside Spring Boot, has up to 200 such threads ready. Your controller is called by many of them *at the same moment*. That's why this part matters, even if you never write `new Thread` in your life.

## Program, process, thread
| | What it is | Shares memory? |
|---|---|---|
| **Process** | A running program, such as your server | No, each has its own |
| **Thread** | One line of work inside it | Yes, all see the same objects |

@art nest
{"layers":[["One process: your Java program","The heap. All objects, seen by every thread"],["Each thread has its own","A stack: its method calls and its local variables"]]}
Own stack, shared heap. Remember this picture. It explains almost every bug of the next chapter.
@end

## Starting a thread
Give it a `Runnable`, something to do:

```run
Thread t = new Thread(() -> System.out.println("I am " + Thread.currentThread().getName()), "cook");
t.start();
t.join();
System.out.println("I am " + Thread.currentThread().getName());
```

- **`start()`** makes a new thread that begins to work. Your own one goes on at once.
- **`join()`** waits until the other one is done.

There is also `class Cook extends Thread`. It works, but then your class can't extend anything else, and work and worker are mixed together. Use a `Runnable`.

::: mistake
Calling `run()` instead of `start()`. It looks the same and even prints the right text. But it's only a normal method call, done by your own thread. Nothing runs side by side.
:::

```run
Runnable job = () -> System.out.println("done by " + Thread.currentThread().getName());
Thread t = new Thread(job, "helper");
t.run();
t.start();
t.join();
```

## Nobody promises an order
```run
Thread a = new Thread(() -> { for (int i = 0; i < 3; i++) { System.out.println("tea " + i); pause(20); } });
Thread b = new Thread(() -> { for (int i = 0; i < 3; i++) { System.out.println("  toast " + i); pause(20); } });
a.start(); b.start();
a.join(); b.join();
System.out.println("breakfast");

static void pause(long ms) { try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } }
```

Run it several times. Tea and toast may change places. The operating system decides who works when, and it doesn't tell you. Only one thing is certain: "breakfast" comes last, because of the two `join`.

### It really saves time when there is waiting
```run
static void ask(String what) {
    try { Thread.sleep(200); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
}

long t0 = System.nanoTime();
for (String s : List.of("fees", "marks", "timetable")) ask(s);
System.out.printf("one after another: about %.1f seconds%n", (System.nanoTime() - t0) / 1e9);

t0 = System.nanoTime();
List<Thread> threads = new ArrayList<>();
for (String s : List.of("fees", "marks", "timetable")) { Thread t = new Thread(() -> ask(s)); t.start(); threads.add(t); }
for (Thread t : threads) t.join();
System.out.printf("side by side:      about %.1f seconds%n", (System.nanoTime() - t0) / 1e9);
```

`sleep` stands for a slow database here. Notice the two loops at the end: first start *all*, then wait for all. If you start and join in the same loop, you're back to one after another.

## The life of a thread
@art graph
{"nodes":["NEW","RUNNABLE","BLOCKED","WAITING","TIMED_WAITING","RUNNABLE again","TERMINATED"],"links":[[0,1,"start()"],[1,2,"lock is taken"],[1,3,"join()"],[1,4,"sleep()"],[2,5,""],[3,5,""],[4,5,""],[5,6,"work is done"]]}
It may wait many times or never. But it can only end while it's RUNNABLE.
@end

```run
Thread t = new Thread(() -> { try { Thread.sleep(300); } catch (InterruptedException e) { } });
System.out.println(t.getState());
t.start();
Thread.sleep(100);
System.out.println(t.getState());
t.join();
System.out.println(t.getState());
```

| State | It is |
|---|---|
| NEW | made, not started |
| RUNNABLE | working, or ready and waiting for a processor |
| BLOCKED | in front of a locked door (`synchronized`) |
| WAITING | waiting for somebody, with no time limit |
| TIMED_WAITING | the same, with a time limit |
| TERMINATED | finished. It can't be started again |

When a server hangs, you ask it for a **thread dump** (`jstack`), a list of all threads with their state. Two hundred times "WAITING" at the same line tells you where the problem is.

## Stopping politely
You can't kill a thread, and that's good: it might be in the middle of saving. You *ask* it to stop, with an **interrupt**:

```run
Thread t = new Thread(() -> {
    int n = 0;
    while (!Thread.currentThread().isInterrupted()) {
        try { Thread.sleep(50); n++; }
        catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }
    System.out.println("Stopped after some work: " + (n > 0));
});
t.start();
Thread.sleep(300);
t.interrupt();
t.join();
```

When a sleeping thread is interrupted, `sleep` throws an `InterruptedException` *and forgets the request*. That's why we call `interrupt()` again in the catch: it puts the note back on the door.

::: mistake
`catch (InterruptedException e) { }`. The server wants to shut down, the thread hears it, shrugs and works on. Then the new version can't start. Set the flag again, or leave the method.
:::

::: class
You want your friend to come home from the playground. You don't drag them by the hair. You call. They finish their round and come. And if they were sleeping on the bench, they wake up when you call.
:::

## Daemon threads
The program ends when the last normal thread is done. A **daemon** thread doesn't count. It's for background helpers, such as the garbage collector.

```run
Thread t = new Thread(() -> { while (true) { try { Thread.sleep(1000); } catch (InterruptedException e) { return; } } });
t.setDaemon(true);
t.start();
System.out.println("main is done, and the program ends although the helper never would");
```

## Do more threads always help?
@art compare
{"left":{"title":"Waiting (I/O)","sub":"Database, files, other servers","points":["The processor is free","Many threads help a lot","Nearly all web work is like this"]},"right":{"title":"Working (CPU)","sub":"Resizing pictures, calculating","points":["The processor is full","More threads than cores don't help","Eight cores, about eight threads"]}}
First ask: is it waiting or working?
@end

Each normal thread also costs something, often up to 1 MB for its stack. Ten thousand of them is a bad idea. Chapter 16 shows two ways out: pools and virtual threads.

### A "stupid" question: more threads, more speed?
Up to the number of your cores, for calculating. After that they only push each other aside. If they mostly *wait*, for a database for example, many more make sense. More waiters don't cook faster, but they carry faster.

## Check yourself
::: ask `start()` or `run()`: what's the difference?
`start()` creates a new thread that then calls `run()`. Calling `run()` yourself is a plain method call in the current thread.
:::
::: ask What do threads share, and what does each have for itself?
They share the heap, so all objects and static fields. Each has its own stack with its local variables.
:::
::: ask `sleep` or `join`?
`sleep` waits for a time. `join` waits for another thread to finish. Never use `sleep` to wait for a thread, because you would only be guessing.
:::
::: try Start five threads that each print their number. Run it ten times. Then change the code so that they always print in order.
Join each one before you start the next. They're in order now, and you've lost all the gain. Order and side by side don't go together.
:::

::: remember
Own stack, shared heap. Start all, then join all. Stop by asking.
:::
