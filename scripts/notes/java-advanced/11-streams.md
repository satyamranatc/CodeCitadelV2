# Streams
> Filter, change, sort and group data in a few readable lines, what lazy means, collecting into maps, and when a plain loop is better.
---
## The conveyor belt
Task: the names of all students who passed, in capitals, in order. With a loop you need a new list, an `if`, an `add` and a sort. With a stream you write down *what* you want:

```run
record Student(String name, int marks) {}
List<Student> all = List.of(new Student("Ravi", 67), new Student("Om", 21), new Student("Asha", 82), new Student("Neha", 30));

List<String> passed = all.stream()
    .filter(s -> s.marks() >= 33)
    .map(s -> s.name().toUpperCase())
    .sorted()
    .toList();
System.out.println(passed);
```

@art pipe
{"items":[{"step":"stream()","things":["Ravi 67","Om 21","Asha 82","Neha 30"]},{"step":"filter","say":"passed?","things":["Ravi 67","x Om 21","Asha 82","x Neha 30"]},{"step":"map","say":"to a name in capitals","things":["RAVI","ASHA"]},{"step":"sorted","things":["ASHA","RAVI"]},{"step":"toList","say":"the end","things":["[ASHA, RAVI]"]}]}
Things travel along the belt. Each station does one job.
@end

Every stream has three parts: a **source**, any number of **middle steps**, and one **end**.

| Middle steps give a stream | Ends give a result |
|---|---|
| `filter`, `map`, `flatMap` | `toList`, `collect` |
| `sorted`, `distinct` | `count`, `sum`, `max` |
| `limit`, `skip`, `peek` | `findFirst`, `anyMatch`, `forEach`, `reduce` |

The old list is never changed. A stream doesn't store anything, it only passes things on.

## Lazy: nothing happens until the end
```run
Stream<Integer> s = Stream.of(5, 12, 8, 20).filter(n -> { System.out.println("looking at " + n); return n > 10; });
System.out.println("nothing yet");
System.out.println("found " + s.findFirst().get());
```

Two surprises. The filter ran only when somebody asked for a result. And 8 and 20 were never looked at, because the first hit was enough. Things go through the belt one by one, not station by station.

::: mistake
Using a stream twice. It's like water: gone is gone. You get an `IllegalStateException`. Make a new one from the list, that costs nothing.
:::

## map and flatMap
`map` makes one thing out of one thing. Sometimes each thing holds *several*, and you want them all in one row:

```run
record Batch(String name, List<String> students) {}
List<Batch> batches = List.of(new Batch("A", List.of("Asha", "Ravi")), new Batch("B", List.of("Neha")));

System.out.println(batches.stream().map(Batch::students).toList());
System.out.println(batches.stream().flatMap(b -> b.students().stream()).toList());
```

@art compare
{"left":{"title":"map","sub":"Boxes stay boxes","points":["[Asha, Ravi], [Neha]","Two things in the result"]},"right":{"title":"flatMap","sub":"All boxes emptied onto one table","points":["Asha, Ravi, Neha","Three things in the result"]}}
When you see a list of lists and don't want one, you need flatMap.
@end

## Numbers
For plain numbers there are `IntStream`, `LongStream` and `DoubleStream`, which can calculate:

```run
record Student(String name, int marks) {}
List<Student> all = List.of(new Student("Ravi", 67), new Student("Asha", 82), new Student("Neha", 91));

System.out.println(all.stream().mapToInt(Student::marks).sum());
System.out.println(all.stream().mapToInt(Student::marks).average().orElse(0));
System.out.println(all.stream().mapToInt(Student::marks).summaryStatistics());
System.out.println(all.stream().max(Comparator.comparingInt(Student::marks)).map(Student::name).orElse("nobody"));
System.out.println(IntStream.rangeClosed(1, 5).map(n -> n * n).boxed().toList());
```

`average` and `max` give you an *Optional*, because an empty list has no largest. More about that in the next chapter.

### reduce: fold everything into one
```run
List<Integer> n = List.of(1, 2, 3, 4);
System.out.println(n.stream().reduce(0, (sum, x) -> sum + x));
System.out.println(n.stream().reduce(1, (product, x) -> product * x));
```

@art chain
{"nodes":["0","+1 = 1","+2 = 3","+3 = 6","+4 = 10"]}
It starts with the first value and takes in one thing after the other.
@end

## Collecting into maps
This is where streams become truly strong. Here's what a dashboard needs:

```run
record Student(String name, String city, int marks) {}
List<Student> all = List.of(new Student("Asha", "Indore", 82), new Student("Ravi", "Bhopal", 67), new Student("Neha", "Indore", 30), new Student("Om", "Bhopal", 91));

Map<String, List<String>> names = all.stream().collect(Collectors.groupingBy(Student::city, TreeMap::new, Collectors.mapping(Student::name, Collectors.toList())));
Map<String, Long> count = all.stream().collect(Collectors.groupingBy(Student::city, TreeMap::new, Collectors.counting()));
Map<String, Double> average = all.stream().collect(Collectors.groupingBy(Student::city, TreeMap::new, Collectors.averagingInt(Student::marks)));
Map<Boolean, List<String>> passed = all.stream().collect(Collectors.partitioningBy(s -> s.marks() >= 33, Collectors.mapping(Student::name, Collectors.toList())));

System.out.println(names);
System.out.println(count);
System.out.println(average);
System.out.println(passed);
```

`groupingBy` is `GROUP BY` from SQL. First you say by what, then (if you like) into which map, then what to do with each group.

### toMap, and its trap
```run fails
List<String> names = List.of("Asha", "Ravi", "Asha");
Map<String, Integer> length = names.stream().collect(Collectors.toMap(n -> n, String::length));
```

Two with the same key, and `toMap` refuses. Tell it what to do: `Collectors.toMap(n -> n, String::length, (old, neu) -> old)`.

## From an entity to a DTO
You'll write this line in nearly every Spring service:

```run
record StudentEntity(Long id, String name, String passwordHash) {}
record StudentDto(Long id, String name) {
    static StudentDto from(StudentEntity e) { return new StudentDto(e.id(), e.name()); }
}

List<StudentEntity> rows = List.of(new StudentEntity(1L, "Asha", "$2a$10..."), new StudentEntity(2L, "Ravi", "$2a$10..."));
System.out.println(rows.stream().map(StudentDto::from).toList());
```

The password hash never leaves the house.

## When a loop is better
Streams aren't faster. For small lists they are even a little slower, which nobody will ever notice. They are *clearer*, as long as they stay short.

| Take a stream | Take a loop |
|---|---|
| filter, change, group, count | you need to stop in the middle with conditions |
| reads like a sentence | you change several things at once |
| no side effects | checked exceptions are thrown inside |

::: mistake
Filtering in Java what the database should filter. `repository.findAll().stream().filter(...)` fetches one lakh rows to show five. Write a query: `findByCity("Indore")`.
:::

### And parallelStream?
It spreads the work over all processor cores. That only pays off for heavy calculations on a lot of data. In a web server, all visitors share the same small pool of threads, so one parallel stream can slow down everybody. Leave it alone until you have measured.

::: class
Cutting vegetables for four people with eight cooks. They spend more time handing out knives than cutting.
:::

### A "stupid" question: are streams faster than loops?
Mostly not. Sometimes even a little slower. You take them because they read like the task: only those who passed, their names, sorted. If a plain loop is clearer, write the loop.

## Check yourself
::: ask What is the difference between a middle step and an end?
Middle steps return a stream and are lazy. The end starts the work and gives a result. Without an end nothing runs at all.
:::
::: ask `forEach` or `map`?
`map` makes something new from each thing. `forEach` does something with it and returns nothing. If you fill a list inside `forEach`, you wanted `map(...).toList()`.
:::
::: try From a list of words, find the three most common ones.
Group with `groupingBy(w -> w, counting())`, then `map.entrySet().stream().sorted(Map.Entry.<String, Long>comparingByValue().reversed()).limit(3).map(Map.Entry::getKey).toList()`.
:::

::: remember
Source, middle steps, end. Nothing runs before the end. Short and clear, or take a loop.
:::
