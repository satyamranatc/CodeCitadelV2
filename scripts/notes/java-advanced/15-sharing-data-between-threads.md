# Sharing Data Between Threads
> Race conditions and why they only happen on busy days, synchronized, volatile, atomics and locks, deadlocks, safe collections, and the rule that keeps Spring apps out of trouble.
---
## The last seat
One seat is left in the batch. Asha and Ravi press "Join" at the same moment.

```run
class Batch {
    int free = 1;
    void join(String who) {
        if (free > 0) {
            pause(50);              // the database takes a moment
            free--;
            System.out.println(who + " got a seat");
        }
    }
    static void pause(long ms) { try { Thread.sleep(ms); } catch (InterruptedException e) { } }
}

Batch b = new Batch();
Thread a = new Thread(() -> b.join("Asha")), r = new Thread(() -> b.join("Ravi"));
a.start(); Thread.sleep(10); r.start();
a.join(); r.join();
System.out.println("free seats: " + b.free);
```

Two people, one seat, and -1 free seats. Every line of the code is correct, and together they're wrong.

@art talk
{"who":["Asha","free","Ravi"],"says":[[0,1,"is it > 0?"],[1,0,"yes, 1"],[2,1,"is it > 0?"],[1,2,"yes, 1"],[0,1,"free--"],[2,1,"free--"],[1,1,"-1"]]}
Between looking and taking, the other one also looked. That's a **race condition**.
@end

The worst thing about it: on your laptop, alone, it never happens. It happens on the day the admissions open.

::: class
You look into the fridge: one piece of cake. You go and get a plate. Your brother looks into the fridge: one piece of cake. He gets a plate too. Both of you come back.
:::

### Even `count++` isn't safe
It looks like one step. It is three: read, add, write back.

@art lanes
{"lanes":[{"name":"Thread 1","parts":[[0,24,"reads 5"],[26,50,"adds: 6"],[54,78,"writes 6"]]},{"name":"Thread 2","parts":[[10,34,"reads 5","soft"],[36,60,"adds: 6","soft"],[64,88,"writes 6","soft"]]}]}
Two visitors were counted, and the number only went from 5 to 6.
@end

## synchronized: one at a time
Put a lock on the door. Whoever is inside has the key, and the others wait outside:

```run
class Batch {
    private int free = 1;
    synchronized boolean join(String who) {
        if (free == 0) { System.out.println(who + " is too late"); return false; }
        try { Thread.sleep(50); } catch (InterruptedException e) { }
        free--;
        System.out.println(who + " got a seat");
        return true;
    }
    synchronized int free() { return free; }
}

Batch b = new Batch();
Thread a = new Thread(() -> b.join("Asha")), r = new Thread(() -> b.join("Ravi"));
a.start(); Thread.sleep(10); r.start();
a.join(); r.join();
System.out.println("free seats: " + b.free());
```

@art lanes
{"lanes":[{"name":"Asha","parts":[[0,45,"has the key"]]},{"name":"Ravi","parts":[[8,45,"BLOCKED","stop"],[45,70,"has the key","soft"]]}]}
Looking and taking are now one step that nobody can walk into.
@end

Every object in Java has such a lock. A `synchronized` method uses the one of `this`. With a block you can keep the locked part small: `synchronized (lock) { ... }`.

::: mistake
Locking only the writing. If `join` is locked but `free()` isn't, others may read an old number. Everyone who touches the shared thing must use the *same* lock.
:::

## volatile: look at the real thing
For speed, a thread may keep a copy of a value close to its processor. So it may never notice that another thread has changed it:

```java
private volatile boolean running = true;     // without volatile, this loop may never end

public void run() { while (running) work(); }
public void stop() { running = false; }
```

`volatile` means: always read and write the shared value. It makes changes **visible**. It does *not* make `count++` safe, because that's still three steps.

| | Visible to others | One at a time |
|---|---|---|
| nothing | no promise | no |
| `volatile` | yes | no |
| `synchronized` | yes | yes |
| `AtomicInteger` | yes | yes, for one value |

## Atomic: one step in hardware
For a counter you don't need a lock:

```run
import java.util.concurrent.atomic.*;

AtomicInteger count = new AtomicInteger();
List<Thread> all = new ArrayList<>();
for (int t = 0; t < 4; t++) {
    Thread th = new Thread(() -> { for (int i = 0; i < 10_000; i++) count.incrementAndGet(); });
    th.start();
    all.add(th);
}
for (Thread t : all) t.join();
System.out.println(count.get());
```

Always 40,000. The trick is called **compare and swap**: "Put 6 there, but only if it's still 5. If not, I'll look again." Nobody has to wait. With very many threads, `LongAdder` is even quicker.

## ReentrantLock: a lock with more buttons
```run
import java.util.concurrent.*;
import java.util.concurrent.locks.*;

ReentrantLock lock = new ReentrantLock();
Thread busy = new Thread(() -> {
    lock.lock();
    try { Thread.sleep(400); } catch (InterruptedException e) { } finally { lock.unlock(); }
});
busy.start();
Thread.sleep(50);

if (lock.tryLock(100, TimeUnit.MILLISECONDS)) System.out.println("got it");
else System.out.println("Too busy now. Please try again in a minute.");
busy.join();
```

With `synchronized` you wait, perhaps for ever. With `tryLock` you can give up and say something friendly. But you must unlock it yourself, always in `finally`.

`ReadWriteLock` lets many read at once, but only one write. Good for things that are read often and changed rarely.

## Deadlock: after you. No, after you!
Two threads, two locks, taken in a different order:

```run
Object pen = new Object(), paper = new Object();
Thread a = new Thread(() -> { synchronized (pen) { pause(); synchronized (paper) { System.out.println("Asha writes"); } } });
Thread r = new Thread(() -> { synchronized (paper) { pause(); synchronized (pen) { System.out.println("Ravi writes"); } } });
a.setDaemon(true); r.setDaemon(true);
a.start(); r.start();
a.join(500); r.join(100);
System.out.println("Asha: " + a.getState() + ", Ravi: " + r.getState());

static void pause() { try { Thread.sleep(50); } catch (InterruptedException e) { } }
```

Nobody writes. Each holds what the other needs, and both wait for ever.

@art graph
{"nodes":["Asha has the pen","Ravi has the paper"],"links":[[0,1,"wants the paper"],[1,0,"wants the pen"]]}
A circle of waiting. No error message, no processor load, just silence.
@end

The cure is simple: everyone takes the locks **in the same order**. First pen, then paper, always. For a transfer between two accounts, lock the one with the smaller id first. Databases have the same problem, and the same cure.

## Collections for many threads
An `ArrayList` or `HashMap` that several threads write to loses things or breaks inside. There are versions made for it:

| Instead of | Take | Because |
|---|---|---|
| `HashMap` | `ConcurrentHashMap` | locks only one bucket, not the whole map |
| `ArrayList`, read a lot | `CopyOnWriteArrayList` | each change makes a new copy |
| a queue between threads | `LinkedBlockingQueue` | waits by itself when empty or full |

```run
import java.util.concurrent.*;

Map<String, Integer> visits = new ConcurrentHashMap<>();
List<Thread> all = new ArrayList<>();
for (int t = 0; t < 4; t++) {
    Thread th = new Thread(() -> { for (int i = 0; i < 1000; i++) visits.merge("/home", 1, Integer::sum); });
    th.start();
    all.add(th);
}
for (Thread t : all) t.join();
System.out.println(visits);
```

`merge` is one single step here. But "get, add one, put" written by you is three, even on a `ConcurrentHashMap`. The map is safe. Your three lines are not.

### Producer and consumer
One side makes work, the other does it. A `BlockingQueue` stands between them:

```run
import java.util.concurrent.*;

BlockingQueue<String> belt = new ArrayBlockingQueue<>(2);
Thread cook = new Thread(() -> {
    try { for (String d : List.of("dosa", "idli", "vada", "END")) belt.put(d); } catch (InterruptedException e) { }
});
cook.start();
for (String d = belt.take(); !d.equals("END"); d = belt.take()) System.out.println("serving " + d);
```

`put` waits when the belt is full, `take` waits when it's empty. Under the hood are `wait()` and `notifyAll()`, which you should know for interviews and not write yourself.

@art graph
{"nodes":["Cook: put()","Belt with room for 2","Waiter: take()"],"links":[[0,1,"waits if full"],[1,2,"waits if empty"]]}
The belt gives both sides their own speed. Message queues in large systems are the same idea.
@end

## The best way: don't share
The safest lock is the one you don't need.

1. **Use local variables.** They live on the thread's own stack. Nobody else can see them.
2. **Use things that can't change.** Strings, records, `List.of`. A thousand threads may read them.
3. **Let the database count.** It's made for it.

### The rule for Spring
Spring makes *one* object of each service, and all 200 threads use the same one:

```java
@Service
class FeeService {
    private String currentStudent;          // wrong! shared by everybody

    void pay(String student) {
        currentStudent = student;
        save(currentStudent);               // perhaps somebody else's name by now
    }
}
```

Asha pays, and Ravi's name is on the receipt. A service may have fields for its *tools* (repository, other services), which never change. It must not have fields for the *visitor*.

And if there are two servers? Then a lock in Java protects nothing, because each server has its own. The last seat must be protected in the database: `UPDATE batch SET free = free - 1 WHERE id = 7 AND free > 0`, and look whether one row was changed.

::: ask Where does Spring Security keep "who is signed in"?
In a `ThreadLocal`: a variable where each thread sees only its own value. Like a coat pocket for each waiter. It must be emptied afterwards, because the thread comes back from the pool for the next visitor. Spring does that for you.
:::

### A "stupid" question: it worked a hundred times. So is it right?
No, and that's what makes this chapter hard. Two threads only collide sometimes: in the evening, under load, at the customer's. You can't test it away. You have to *think* it away.

## Check yourself
::: ask What is a race condition?
The result depends on which thread happens to be quicker. Usually two threads read, then both change, and one change is lost.
:::
::: ask `volatile` or `AtomicInteger` for a counter?
`AtomicInteger`. With `volatile` everyone sees the newest value, but two can still add to the same one.
:::
::: ask How do you prevent a deadlock?
Take several locks always in the same order, hold them for a short time, or use `tryLock` with a time limit.
:::
::: try Write `transfer(Account from, Account to, int amount)` so that two transfers in opposite directions can't block each other.
Compare the ids, lock the smaller first: `Account first = from.id < to.id ? from : to;`, then the other one, in two nested `synchronized` blocks. Check the balance *inside*.
:::

::: remember
Looking and changing must be one step. Same data, same lock, same order. Best of all: no shared data.
:::
