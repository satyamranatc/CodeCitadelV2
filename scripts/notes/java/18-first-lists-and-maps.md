# First Lists and Maps
> ArrayList for a row that grows, HashMap for finding things by name, HashSet for no doubles, sorting them, and the mistakes everybody makes once.
part: Building something
---
You planned a wedding for 200 and printed 200 chairs' worth of numbers. Then your uncle calls: "We're bringing a few more." An array says no: 200 boxes, for ever. In real life you never know how many will come. You need something that grows.

## ArrayList: an array that grows
```run
List<String> guests = new ArrayList<>();

guests.add("Asha");
guests.add("Ravi");
guests.add("Meera");
guests.add(1, "Kabir");

System.out.println(guests);
System.out.println(guests.get(0) + ", " + guests.size() + " guests");

guests.set(0, "Diya");
guests.remove("Ravi");
System.out.println(guests + " " + guests.contains("Meera"));
```

In your own file this needs `import java.util.*;` at the top.

Let's read the first line. `List` is the interface: something with an order, where you can add and get. `ArrayList` is the class that does the work. `<String>` says what may go in. The empty `<>` means "the same as on the left".

| You want to | Array | ArrayList |
|---|---|---|
| make one | `new String[3]` | `new ArrayList<>()` |
| read | `a[0]` | `list.get(0)` |
| change | `a[0] = "x"` | `list.set(0, "x")` |
| add at the end | not possible | `list.add("x")` |
| how many | `a.length` | `list.size()` |
| print | `Arrays.toString(a)` | just print it |

### Numbers go in as Integer
```run
List<Integer> marks = new ArrayList<>(List.of(88, 61, 95));
marks.add(72);

int sum = 0;
for (int m : marks) sum += m;
System.out.println(sum / (double) marks.size());

Collections.sort(marks);
System.out.println(marks + " best: " + marks.getLast());
```

`List<int>` isn't allowed, only objects are. So the wrapper steps in, and Java wraps and unwraps by itself. (`getLast()` came with Java 21. Before that: `marks.get(marks.size() - 1)`.)

::: mistake
`marks.remove(1)` on a list of numbers. Does it take out the *number* 1, or the one at *place* 1? Place 1! For the value, write `marks.remove(Integer.valueOf(61))`.
:::

### Don't saw off the branch you sit on
```run fails
List<String> names = new ArrayList<>(List.of("Asha", "Ravi", "Meera", "Om"));

for (String n : names) {
    if (n.length() == 4) names.remove(n);
}
```

A `ConcurrentModificationException`: you changed the list while the loop was walking through it. Say it in one line instead:

```run
List<String> names = new ArrayList<>(List.of("Asha", "Ravi", "Meera", "Om"));
names.removeIf(n -> n.length() == 4);
System.out.println(names);
```

Read the arrow as "each n, for which". Remove if, for each n, its length is 4.

## HashMap: find it by its name
A phone book. You don't read it from page one. You look for the *name*, and there's the *number*. A **map** holds such pairs: a **key** and its **value**.

```run
Map<String, Integer> price = new HashMap<>();

price.put("tea", 10);
price.put("coffee", 25);
price.put("samosa", 15);
price.put("tea", 12);

System.out.println(price.get("tea"));
System.out.println(price.get("pizza"));
System.out.println(price.getOrDefault("pizza", 0));
System.out.println(price.containsKey("coffee") + " " + price.size());
```

- Every key exists **once**. The second `put` for tea replaced the price.
- A key that isn't there gives `null`. `getOrDefault` gives you something better.
- And it's quick: with a million entries, `get` takes about as long as with ten. How that's possible is one of the nicest stories in Java Advanced.

### Counting: the pattern you'll use for ever
```run
String text = "to be or not to be";
Map<String, Integer> count = new TreeMap<>();

for (String word : text.split(" ")) {
    count.put(word, count.getOrDefault(word, 0) + 1);
}

for (Map.Entry<String, Integer> e : count.entrySet()) {
    System.out.println(e.getKey() + " " + e.getValue());
}
```

"How many so far? Take 0 if it's new. Plus one, and put it back." Words, votes, visitors, letters: always these lines. We took a `TreeMap` here, which keeps the keys sorted. A `HashMap` has no order at all, so never rely on one.

## HashSet: each one only once
```run
Set<String> cities = new TreeSet<>();
for (String c : new String[] {"Indore", "Bhopal", "Indore", "Ujjain", "Bhopal"}) {
    if (!cities.add(c)) System.out.println(c + " was there already");
}
System.out.println(cities);
```

A **set** throws out doubles. `add` even tells you with `false` if it was there already. `HashSet` is the quickest, `TreeSet` keeps them sorted.

## Which one?
@art flow
{"items":[["Is the order important, or can things come twice?","List, so ArrayList"],["Do I look things up by a name, an id, a code?","Map, so HashMap"],["Do I only ask “is it in there?”, and each one counts once?","Set, so HashSet"],["Do I know the number for certain, and it never changes?","An array is fine"]]}
Four questions. With these you'll choose right nine times out of ten.
@end

## Your own objects in a list
```run
class Student {
    final String name;
    final int marks;
    Student(String name, int marks) { this.name = name; this.marks = marks; }
    @Override public String toString() { return name + " " + marks; }
}

List<Student> all = new ArrayList<>();
all.add(new Student("Ravi", 61));
all.add(new Student("Asha", 88));
all.add(new Student("Meera", 61));

all.sort(Comparator.comparingInt((Student s) -> s.marks).reversed().thenComparing(s -> s.name));
System.out.println(all);

Map<String, Student> byName = new HashMap<>();
for (Student s : all) byName.put(s.name, s);
System.out.println(byName.get("Meera"));
```

`Comparator` says how to sort, in nearly plain English: compare by marks, the other way round, then by name. Unlike `Comparable` from the last chapter, you can have as many of these as you like.

::: class
One friend sorts his books by colour, one by size, one by author. The books are the same. The *Comparator* is the friend.
:::

### Lists you can't change
```run fails
List<String> days = List.of("Mon", "Tue", "Wed");
days.add("Thu");
```

`List.of` makes a fixed list, good for things that never change. If you want to go on adding, wrap it: `new ArrayList<>(List.of(...))`.

### A "stupid" question: if ArrayList can do more, why did I learn arrays at all?
Because there's an array *inside* the ArrayList. When it's full, a larger one is made and everything is carried over. And because arrays are everywhere: in `main`, in `split`, in coding rounds, in pictures and sound. *Jo andar chal raha hai, woh pata hona chahiye.*

## Practice
::: try Print the numbers that appear more than once in `{3, 7, 3, 9, 7, 1}`.
```run
Set<Integer> seen = new HashSet<>(), twice = new TreeSet<>();
for (int n : new int[] {3, 7, 3, 9, 7, 1}) {
    if (!seen.add(n)) twice.add(n);
}
System.out.println(twice);
```
:::
::: try Two numbers in `{2, 7, 11, 15}` that make 18 together. With one loop only.
```run
int[] a = {2, 7, 11, 15};
Map<Integer, Integer> at = new HashMap<>();
for (int i = 0; i < a.length; i++) {
    Integer other = at.get(18 - a[i]);
    if (other != null) System.out.println("places " + other + " and " + i);
    at.put(a[i], i);
}
```
"Have I already met the one I need?" It's the most asked question in coding rounds, and it's called **Two Sum**.
:::
::: ask What does `map.get("x")` give when x isn't there? And why is `int n = map.get("x");` dangerous?
It gives `null`. Java then tries to unwrap `null` into an `int`, and that's a `NullPointerException`. Use `getOrDefault`.
:::

::: remember
List for order, Map for looking up, Set for only once. Never change a list inside its own for each loop. Count with `getOrDefault(key, 0) + 1`.
:::
