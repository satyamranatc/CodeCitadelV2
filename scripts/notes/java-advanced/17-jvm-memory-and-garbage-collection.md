# Memory and Garbage Collection
> Where objects live, who throws them away, how a program with a garbage collector can still run out of memory, and the few settings worth knowing.
---
## Stack and heap once more
@art heap
{"stack":[["marks","82"],["asha",0],["list",1]],"heap":[["Student","name → \"Asha\""],["ArrayList","size 1","[0] → the Student"]],"left":"Stack of main","right":"Heap, for everybody"}
Simple values lie directly on the stack. Objects live on the heap, and the stack holds only the way to them.
@end

| | Stack | Heap |
|---|---|---|
| Holds | method calls, local variables | all objects |
| Belongs to | one thread | all threads |
| Is cleaned | when the method ends, at once | by the garbage collector, some time later |
| When it's full | `StackOverflowError` | `OutOfMemoryError` |

```run
class Deep { static int n = 0; static void down() { n++; down(); } }
try { Deep.down(); } catch (StackOverflowError e) { System.out.println("The stack is full after many calls: " + (Deep.n > 1000)); }
```

Each call puts a new sheet on the pile. A method that calls itself without an end fills it up. If you see this in Spring, two objects are often printing each other: student prints batch, batch prints its students, and so on.

### Java passes copies
```run
static void change(int n, StringBuilder text, StringBuilder other) {
    n = 99;
    text.append(" Verma");
    other = new StringBuilder("somebody else");
}

int n = 1;
StringBuilder a = new StringBuilder("Asha"), b = new StringBuilder("Ravi");
change(n, a, b);
System.out.println(n + ", " + a + ", " + b);
```

Java always hands over a **copy of the value**. For an object, the value is the *way* to it. So the method can change the object, but it can't make your variable point to something else.

## The garbage collector
In C you must give memory back yourself. In Java a cleaner goes round. His question isn't "is it old?" but "**can anybody still reach it?**"

@art graph
{"nodes":["Roots: stacks, static fields","Student Asha","Batch","List of students","Student Ravi"],"links":[[0,1,""],[0,2,""],[2,3,""],[3,4,""]]}
Whatever can be reached from the roots stays. Everything else is garbage, even if it points to each other.
@end

### Young and old
Most objects live very short: a string for one answer, a DTO for one request. So the heap is divided:

@art budget
{"name":"The heap (not to scale)","parts":[["Eden",34,"where new objects are made. Emptied often and quickly"],["Survivor",12,"who lived through a round or two"],["Old",54,"who stayed for long: caches, Spring's services"]]}
Cleaning Eden is cheap, because almost nothing in there is still alive.
@end

Next to it is the **Metaspace**, with the classes themselves.

| Collector | Good for |
|---|---|
| **G1** | The normal choice, a good middle |
| **ZGC** | Very short pauses, even with a huge heap |
| **Parallel** | The most work done, longer pauses. For night jobs |
| **Serial** | Tiny programs with one core |

While it cleans, the program stands still for a moment. With G1 that's usually some milliseconds. `System.gc()` is only a polite request. Don't write it.

::: class
A restaurant table. After each guest the plates are cleared at once, that's quick. Once in a while the storeroom is tidied, and that takes longer. Nobody tidies the whole house after every cup of tea.
:::

## A memory leak, in spite of the cleaner
The cleaner only takes what nobody can reach. If you hold on to something by mistake, it stays for ever.

```run
class Server {
    static final List<byte[]> CACHE = new ArrayList<>();
    static void visit() { CACHE.add(new byte[1024]); }       // and never removed
}

for (int i = 0; i < 1000; i++) Server.visit();
System.out.println(Server.CACHE.size() + " KB that nobody needs, after 1,000 visits");
System.out.println("after a lakh visits: about " + 100_000 / 1024 + " MB");
```

@art curve
{"x":"days","y":"memory used","lines":[{"name":"healthy","points":[[0,20],[12,42],[14,20],[26,42],[28,20],[40,42],[42,20],[60,42],[62,20],[80,42],[82,20],[100,40]]},{"name":"a leak","tone":"danger","points":[[0,20],[12,44],[14,30],[34,58],[36,42],[60,76],[62,62],[84,96],[86,90],[90,98]]}]}
Saw teeth are normal. Look at the *lowest* points: if they climb, something is leaking.
@end

The usual suspects:

- a `static` map used as a cache, with no limit
- connections, files and streams that were never closed
- `ThreadLocal` values that weren't removed
- listeners that were added and never taken off
- `findAll()` on a table that grew to a million rows (not a leak, but it dies the same way)

### Finding it
1. Start with `-XX:+HeapDumpOnOutOfMemoryError`. When it crashes, Java writes the whole heap into a file.
2. Open the file in **Eclipse MAT** or **VisualVM**.
3. Look for what holds the most memory, and *who holds it*.

::: mistake
"We have an OutOfMemoryError, so let's give it 8 GB." With a leak, it only crashes on Thursday instead of Monday. First look at what fills it.
:::

## From source code to a running program
@art graph
{"nodes":["Main.java","Main.class (bytecode)","Class loader","Interpreter: starts at once","JIT: hot code to machine code"],"links":[[0,1,"javac"],[1,2,"java"],[2,3,""],[3,4,"called often"]]}
Java starts slowly and gets quicker while it runs.
@end

The **JIT** watches which methods are called often, and translates these into real machine code. So a server is slower in the first minutes after a start. That's why you don't measure speed with the first request.

The **class loader** loads a class the first time it's needed. That's where the `ClassNotFoundException` comes from: at run time a library is missing that was there when you compiled.

## The settings you need
| Setting | Meaning |
|---|---|
| `-Xmx512m` | At most 512 MB of heap |
| `-Xms512m` | Start with that much |
| `-XX:MaxRAMPercentage=75` | 75% of what the container has. Good for Docker |
| `-XX:+UseZGC` | Choose another collector |

```run
Runtime r = Runtime.getRuntime();
System.out.println("cores known: " + (r.availableProcessors() >= 1));
System.out.println("heap limit known: " + (r.maxMemory() > 0));
long before = r.totalMemory() - r.freeMemory();
byte[][] big = new byte[20][];
for (int i = 0; i < 20; i++) big[i] = new byte[1_000_000];
long after = r.totalMemory() - r.freeMemory();
System.out.println("20 arrays of 1 MB need about " + Math.round((after - before) / 1e7) * 10 + " MB");
```

The whole process needs more than the heap: threads, Metaspace, buffers. If a container has 512 MB and you give the heap all of it, the system kills it, without any Java error. In the log you only see "Killed" or code 137.

A small Spring Boot app is happy with about 300 to 500 MB altogether.

## Soft hands
You don't need to fight for each byte. Three habits are enough:

1. Keep variables in the smallest place: local before field, field before static.
2. Give every cache a limit. (Remember the LRU cache from chapter 8.)
3. Read large things piece by piece: pages from the database, lines from a file.

### A "stupid" question: the garbage collector cleans up, so how can memory run out?
It only throws away what nobody is holding any more. If you put everything into a static list and never take it out, you're still holding it. *Pakad ke rakhoge toh safai kaise hogi?*

## Check yourself
::: ask When may the collector remove an object?
When it can't be reached any more from a root: a running method's variables, a static field, a running thread. Two objects that only point to each other are garbage too.
:::
::: ask Is Java "pass by reference"?
No, always by value. For objects, the value is a reference, and it's copied. So you can change the object, but not the caller's variable.
:::
::: ask `StackOverflowError` or `OutOfMemoryError`: what do you look for?
Stack: a method calling itself without an end. Heap: too many objects held too long, or one that is far too large.
:::
::: try Find the leak: a static `Map<String, Session>` gets an entry at each login, and nothing at logout.
Remove it at logout, and also after 30 minutes without use, because most people never press "log out". Better still, let a tool such as Caffeine or Redis do it.
:::

::: remember
Reachable stays, the rest goes. Every static collection is a possible leak. Set `-Xmx` below what the container has.
:::
