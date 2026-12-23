# Sorting, Queues and Choosing Well
> Comparable and Comparator, sorting by several things, queues, stacks and priority queues, and a simple way to choose the right collection.
---
The hospital, emergency ward. A man with a cut finger came first. A woman with a heart attack came just now. Who goes in? "First come, first served" is one rule. It isn't the only one, and today you'll learn to write down your own.

## How does Java know what comes first?
For numbers and text it's clear. But which *student* comes first? By name, by marks, by date? You must say.

@art compare
{"left":{"title":"Comparable","sub":"The class itself knows","points":["One natural order","compareTo(other)","Written inside the class","“Students are sorted by roll number”"]},"right":{"title":"Comparator","sub":"Somebody from outside says it","points":["As many orders as you like","compare(a, b)","Written where you need it","“Today by marks, please”"]}}
Both answer with a number: below zero means “first one first”, zero means “the same”.
@end

```run
record Student(int roll, String name, int marks) implements Comparable<Student> {
    public int compareTo(Student o) { return Integer.compare(roll, o.roll); }
}
List<Student> list = new ArrayList<>(List.of(new Student(3, "Ravi", 82), new Student(1, "Neha", 91), new Student(2, "Asha", 82)));

Collections.sort(list);
list.forEach(s -> System.out.println(s.roll() + " " + s.name()));
list.sort(Comparator.comparing(Student::name));
System.out.println(list.stream().map(Student::name).toList());
```

### By two things
A merit list: highest marks first, and with the same marks by name.

```run
record Student(String name, int marks) {}
List<Student> list = new ArrayList<>(List.of(new Student("Ravi", 82), new Student("Neha", 91), new Student("Asha", 82)));
list.sort(Comparator.comparingInt(Student::marks).reversed().thenComparing(Student::name));
list.forEach(s -> System.out.println(s.marks() + " " + s.name()));
```

Read it aloud: compare by marks, turned around, then by name. Good code sounds like a sentence.

::: mistake
Writing `return a.marks() - b.marks();`. With very large and very small numbers the result runs over and gets the wrong sign. Use `Integer.compare(a, b)`.
:::

### When something is null
```run
List<String> cities = new ArrayList<>(Arrays.asList("Indore", null, "Bhopal"));
cities.sort(Comparator.nullsLast(Comparator.naturalOrder()));
System.out.println(cities);
```

Java's sort is **stable**: things that count as the same keep the order they had. That's why you can sort by name first and then by marks.

## Queue: first come, first served
Emails to send, exams to mark, orders to pack: work that stands in line.

@art chain
{"nodes":["Asha","Ravi","Neha","Om"]}
Asha came first and goes first. New ones join at the end. That's FIFO: first in, first out.
@end

```run
Queue<String> line = new ArrayDeque<>();
line.offer("Asha");
line.offer("Ravi");
line.offer("Neha");
System.out.println("next: " + line.peek());
while (!line.isEmpty()) System.out.println("serving " + line.poll());
System.out.println(line.poll());
```

`peek` only looks. `poll` takes it out, and gives `null` when nobody is there.

## Stack: last in, first out
The undo button. The back button. The plates in your kitchen. For this too, take an `ArrayDeque` (the old class `Stack` still exists, but is slower for no good reason).

```run
static boolean balanced(String code) {
    Deque<Character> open = new ArrayDeque<>();
    for (char c : code.toCharArray()) {
        if ("([{".indexOf(c) >= 0) open.push(c);
        else if (")]}".indexOf(c) >= 0) {
            if (open.isEmpty() || "([{".indexOf(open.pop()) != ")]}".indexOf(c)) return false;
        }
    }
    return open.isEmpty();
}

System.out.println(balanced("{ a[(1 + 2)] }"));
System.out.println(balanced("{ a[(1 + 2]) }"));
```

Each closing bracket must fit the *last* opened one. Your editor does exactly this when it underlines a bracket in red.

## PriorityQueue: the most urgent first
In a hospital, nobody is treated in the order they came in.

```run
record Patient(String name, int urgency) {}
Queue<Patient> room = new PriorityQueue<>(Comparator.comparingInt(Patient::urgency).reversed());
room.offer(new Patient("Ravi, cough", 2));
room.offer(new Patient("Meera, heart", 10));
room.offer(new Patient("Om, broken arm", 6));
while (!room.isEmpty()) System.out.println(room.poll().name());
```

Inside is a **heap**: a tree where every parent is more urgent than its children. It's kept in a plain array, and only the top is guaranteed to be right.

@art binary
{"nodes":["2","4","3","9","7","5","8"],"numbers":true}
A heap with the smallest on top. The small numbers are places in the array. The children of place i are at 2i + 1 and 2i + 2.
@end

Adding or taking out needs only a few swaps on one path, O(log n). So it's perfect for "the ten best out of a million":

```run
List<Integer> scores = new Random(7).ints(100_000, 0, 1_000_000).boxed().toList();
Queue<Integer> best = new PriorityQueue<>();
for (int s : scores) { best.offer(s); if (best.size() > 3) best.poll(); }
System.out.println(best.stream().sorted(Comparator.reverseOrder()).toList());
System.out.println(scores.stream().sorted(Comparator.reverseOrder()).limit(3).toList());
```

Both are right. The first one never holds more than four numbers, and doesn't sort the other 99,997.

::: mistake
Printing a `PriorityQueue` and expecting a sorted list. Only `poll()` gives you the right order, one after the other.
:::

## Choosing
@art graph
{"nodes":["What do you need?","Look up by a key","Keep things","Work through them","HashMap, or TreeMap if sorted","ArrayList, or HashSet if no doubles","Queue: in order, or by priority"],"links":[[0,1,""],[0,2,""],[0,3,""],[1,4,""],[2,5,""],[3,6,""]]}
ArrayDeque keeps the order, PriorityQueue takes the most urgent. When in doubt: ArrayList and HashMap. They are right nine times out of ten.
@end

| | Find | Add | In order? | Doubles? |
|---|---|---|---|---|
| ArrayList | by place O(1), by value O(n) | end O(1) | as added | yes |
| HashSet, HashMap | O(1) | O(1) | no | no |
| LinkedHashMap | O(1) | O(1) | as added | no |
| TreeSet, TreeMap | O(log n) | O(log n) | sorted | no |
| ArrayDeque | ends O(1) | ends O(1) | as added | yes |
| PriorityQueue | top O(1) | O(log n) | only the top | yes |

::: class
A kitchen has a drawer, a shelf and a hook. You *can* put the spoons on the shelf. But after a week of looking for spoons, you'll know why someone invented the drawer.
:::

## In Spring Boot
You'll rarely sort big lists in Java. The database does it better: `findAll(Sort.by("marks").descending())`. Sort in Java when the data is already there, and small.

And a queue in memory is gone when the server restarts. For work that mustn't get lost, use a table in the database, or a tool such as RabbitMQ or Kafka.

### A "stupid" question: how do I remember which collection to use?
Ask what you do most. In order and by position: `ArrayList`. Looking up by key: `HashMap`. Only once each: `HashSet`. Everything else is for special days.

## Check yourself
::: ask Comparable or Comparator: one sentence.
`Comparable` is the natural order, written inside the class. `Comparator` is any other order, written outside, and you can have as many as you want.
:::
::: ask Why should `compareTo` fit together with `equals`?
A `TreeSet` uses only `compareTo`. If it says 0 for two different students with the same marks, the second one is thrown away as a double.
:::
::: try Sort words by length, and words of the same length from Z to A.
`words.sort(Comparator.comparingInt(String::length).thenComparing(Comparator.reverseOrder()));`
:::

::: remember
`comparing`, `reversed`, `thenComparing`. Line or stack: `ArrayDeque`. Most urgent first: `PriorityQueue`.
:::
