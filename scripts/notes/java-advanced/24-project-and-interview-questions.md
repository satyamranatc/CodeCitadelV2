# Project and Interview Questions
> One small backend in plain Java that uses almost everything, the questions interviewers ask, and your first week with Spring Boot.
---
You've learnt every note. You know the names of the strings. And now your cousin says: "Play something!" That's a different moment, and it only gets easier by playing. So let's play.

## Put it all together
Reading is comfortable. Building shows you what you've really understood. Here's a fee desk for an institute, in layers, with rules, errors, streams and safe numbers. And without any framework.

@art graph
{"nodes":["FeeDesk: the rules","StudentRepository","PaymentRepository","Maps in memory"],"links":[[0,1,""],[0,2,""],[1,3,""],[2,3,""]]}
The same layers as in Spring. Later, the two repositories become interfaces of Spring Data, and the desk hardly changes.
@end

```run
import java.time.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

enum Method { UPI, CARD, CASH }
record Student(long id, String name, long feePaise) {
    Student { if (name == null || name.isBlank()) throw new IllegalArgumentException("A student needs a name"); }
}
record Payment(long id, long studentId, long paise, Method method, LocalDate day) {}
record Balance(String name, long due) {}

class NotFound extends RuntimeException { NotFound(String what) { super(what + " was not found"); } }
class TooMuch extends RuntimeException { TooMuch(long due) { super("Only " + Money.text(due) + " is due"); } }
class Money { static String text(long paise) { return "₹%,d.%02d".formatted(paise / 100, paise % 100); } }

class Repository<T> {
    private final Map<Long, T> rows = new ConcurrentSkipListMap<>();
    private final AtomicLong next = new AtomicLong(1);
    T add(LongFunction<T> make) { long id = next.getAndIncrement(); T t = make.apply(id); rows.put(id, t); return t; }
    Optional<T> find(long id) { return Optional.ofNullable(rows.get(id)); }
    List<T> all() { return List.copyOf(rows.values()); }
}

class FeeDesk {
    private final Repository<Student> students; private final Repository<Payment> payments; private final Clock clock;
    FeeDesk(Repository<Student> s, Repository<Payment> p, Clock c) { students = s; payments = p; clock = c; }

    Student join(String name, long fee) { return students.add(id -> new Student(id, name, fee)); }
    long due(long id) {
        Student s = students.find(id).orElseThrow(() -> new NotFound("Student " + id));
        return s.feePaise() - payments.all().stream().filter(p -> p.studentId() == id).mapToLong(Payment::paise).sum();
    }
    synchronized Payment pay(long id, long paise, Method how) {
        long due = due(id);
        if (paise <= 0) throw new IllegalArgumentException("Pay something above zero");
        if (paise > due) throw new TooMuch(due);
        return payments.add(n -> new Payment(n, id, paise, how, LocalDate.now(clock)));
    }
    List<Balance> owing() {
        return students.all().stream().map(s -> new Balance(s.name(), due(s.id()))).filter(b -> b.due() > 0)
            .sorted(Comparator.comparingLong(Balance::due).reversed()).toList();
    }
    Map<Method, Long> byMethod() {
        return payments.all().stream().collect(Collectors.groupingBy(Payment::method, TreeMap::new, Collectors.summingLong(Payment::paise)));
    }
}

Clock clock = Clock.fixed(Instant.parse("2026-03-05T05:00:00Z"), ZoneId.of("Asia/Kolkata"));
FeeDesk desk = new FeeDesk(new Repository<>(), new Repository<>(), clock);
Student asha = desk.join("Asha", 12_000_00), ravi = desk.join("Ravi", 8_000_00);

System.out.println(desk.pay(asha.id(), 5_000_00, Method.UPI));
desk.pay(asha.id(), 2_500_50, Method.CASH);
desk.pay(ravi.id(), 8_000_00, Method.UPI);
for (Balance b : desk.owing()) System.out.println(b.name() + " owes " + Money.text(b.due()));
desk.byMethod().forEach((m, sum) -> System.out.println(m + " " + Money.text(sum)));

for (Runnable wrong : List.<Runnable>of(() -> desk.pay(asha.id(), 99_999_00, Method.UPI), () -> desk.due(42), () -> desk.join(" ", 1))) {
    try { wrong.run(); } catch (RuntimeException e) { System.out.println(e.getClass().getSimpleName() + ": " + e.getMessage()); }
}
```

Read it twice, and find in it: a record with a check, an enum, your own exceptions, generics, Optional, streams, `groupingBy`, a lock, an atomic counter, money in paise, a clock that tests can stop, and dependency injection.

### Now make it yours
1. Add a late fee of ₹200 after the 10th. The clock makes it testable.
2. Read the students from a CSV file, and report broken lines.
3. Put the small HTTP server from chapter 23 in front of it.
4. Write five JUnit tests for `pay`. Think of the edges.
5. Replace the maps by JDBC, without changing `FeeDesk`.

If number 5 works, you've understood layers.

## Interview: strings and objects
Say the answer aloud before you open it.

::: ask Why are strings immutable?
Safe to share between threads, safe as keys in a map, safe for names and addresses after a check, and the string pool can share them.
:::
::: ask `==` and `equals`?
`==` asks whether it's the same object. `equals` asks whether it means the same, if the class says what that is. Enums and simple numbers with `==`, all else with `equals`.
:::
::: ask String, StringBuilder, StringBuffer?
String never changes. StringBuilder can change and isn't locked. StringBuffer is the same with locks, from old days.
:::
::: ask What is the contract between `equals` and `hashCode`?
Equal objects must have the same hash code. Different ones may share one. Otherwise HashMap looks into the wrong bucket.
:::

## Interview: collections
::: ask How does a HashMap work inside?
An array of buckets. The key's hash, mixed and folded into the size, gives the bucket. Inside, `equals` finds the key. At 75% full it doubles. A bucket with more than 8 entries becomes a tree, if there are at least 64 buckets.
:::
::: ask ArrayList or LinkedList?
ArrayList in nearly all cases: quick by place and close together in memory. LinkedList must walk to every place. For queues, ArrayDeque.
:::
::: ask HashMap, Hashtable, ConcurrentHashMap?
HashMap isn't made for several threads. Hashtable locks the whole map and is out of date. ConcurrentHashMap locks only single buckets, and reading is free. The last two don't allow null.
:::
::: ask What is fail-fast?
The iterators of ArrayList and HashMap throw a `ConcurrentModificationException` when the collection changes while you go through it. `ConcurrentHashMap` doesn't: its iterators go on and may or may not show the change.
:::

## Interview: threads
::: ask What does `synchronized` do?
It takes the lock of an object. Only one thread at a time can hold it. And when it's given back, the next thread sees all the changes.
:::
::: ask `wait()` and `sleep()`?
`sleep` pauses and keeps its locks. `wait` gives the lock back and waits for `notify`, and may only be called inside `synchronized`.
:::
::: ask `Runnable` and `Callable`?
Runnable returns nothing and can't throw checked exceptions. Callable returns a value and may throw. You get the value through a Future.
:::
::: ask What are virtual threads good for?
For very many tasks that mostly wait. They're cheap because Java parks them while they wait. They don't make calculations quicker.
:::

## Interview: modern Java and the JVM
::: ask `map` and `flatMap`?
`map` makes one thing out of one thing. `flatMap` makes several and puts them all into one stream.
:::
::: ask When is an object garbage?
When no root can reach it any more. How many objects point to it doesn't matter.
:::
::: ask What happens at `@Transactional`?
Spring hands out a proxy. It opens a transaction, calls your method, and commits, or rolls back for a RuntimeException. Calls from inside the same class don't go through it.
:::
::: ask What is dependency injection, and why?
A class says in its constructor what it needs, and gets it from outside. So parts can be exchanged, tested with stand-ins, and you can see at a glance what a class depends on.
:::

### What does this print?
```run
String s = "java";
s.concat(" advanced");
System.out.println(s);

List<Integer> list = new ArrayList<>(List.of(5, 1, 3));
list.remove(1);
System.out.println(list);

System.out.println(0.1 + 0.2 == 0.3);
System.out.println("a" + 1 + 2);
System.out.println(1 + 2 + "a");
System.out.println(Stream.of(1, 2, 3).filter(n -> n > 5).findFirst().isPresent());
```

Cover the answers, write down your own, then compare. If one surprised you, go back to that chapter.

## Your first week with Spring Boot
@art years
{"items":[["Day 1","start.spring.io","Spring Web and H2. One @RestController that says hello"],["Day 2","The fee desk as a service","@Service, @RestController, records as DTOs"],["Day 3","JPA","Two entities, two repositories. Watch the SQL in the log"],["Day 4","Checks and errors","@Valid and one @RestControllerAdvice"],["Day 5","Tests","Mockito for the desk, @WebMvcTest for the controller"],["Day 6","Real database, real server","MySQL, settings from the environment, Docker"],["Day 7","Rest","Go for a walk. It settles while you walk"]]}
An hour or two a day. You'll know almost every word you meet.
@end

::: class
You've spent weeks in the workshop: saw, plane, glue, joints. Now somebody opens the door to a hall full of machines. Others press buttons there and hope. You look at a machine and think: "Ah, that's a very fast saw."
:::

::: mistake
Starting with microservices, Kafka and Kubernetes because they're in every job advert. One clean app with five endpoints, tests and a database shows more than ten half-finished services. Interviewers open your GitHub and read *one* class.
:::

### A "stupid" question: how large does my project have to be?
Small, and finished. A fee desk that really runs, with three tests and a README, beats a half-built Amazon. In the interview they'll ask, "Why did you do it like this?" You need an answer, not more code.

::: remember
Build one small thing, finish it, and explain it aloud. Then go on to Spring Boot. You're ready.
:::
