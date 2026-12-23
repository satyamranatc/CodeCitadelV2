# Sets and Maps
> How a HashMap finds one thing among a million at once, buckets and collisions, the methods that replace ten lines, and which Map or Set to choose.
---
## The question a list can't answer quickly
"Which student has the phone number 98765…?" In a list of one lakh you may look at one lakh students. A `HashMap` looks at about *one*. How can that be?

::: class
The cloakroom at a wedding. You give your coat and get token 37. Later nobody searches through 500 coats. They walk straight to hook 37. The token *is* the place.
:::

## HashMap from the inside
A `HashMap` is an array. Its places are called **buckets**. From the key, Java works out a number, and from that number the bucket.

@art flow
{"items":[["key.hashCode()","\"Asha\" becomes 2050251"],["Fold it into the size","With 8 buckets, that gives bucket 4"],["Look only into bucket 4","Compare with equals until it fits"]]}
Three small steps, whether there are ten keys or ten million.
@end

These are the real buckets for six names in a map with 8 places:

```run
int size = 8;
for (String key : List.of("Asha", "Ravi", "Meera", "Neha", "Kabir", "Zoya")) {
    int h = key.hashCode();
    int bucket = (h ^ (h >>> 16)) & (size - 1);
    System.out.println(key + " -> hash " + h + " -> bucket " + bucket);
}
```

@art buckets
{"size":8,"items":[["Asha",4],["Ravi",4],["Neha",4],["Meera",0],["Kabir",3],["Zoya",7]]}
Three names share bucket 4. That's a **collision**. It isn't a mistake, it only means a few more comparisons.
@end

Now you see why the two methods belong together: `hashCode` finds the bucket, `equals` finds the right one inside.

### When it gets crowded
A new map has 16 buckets. When it's three quarters full, at more than 12 entries, it doubles and sorts everyone into the new buckets. The three quarters are called the **load factor**.

And if very many land in *one* bucket? Since Java 8, a bucket with more than 8 entries turns into a small sorted tree (once the map has at least 64 buckets). So even the worst case stays quick.

::: mistake
Relying on the order of a `HashMap`. It looks sorted in your small test, then one entry more doubles the map, and everything jumps. If you need an order, choose a map that promises one.
:::

## Everyday work with a map
```run
Map<String, Integer> fees = new HashMap<>();
fees.put("Java", 15000);
fees.put("SQL", 8000);
fees.put("Java", 12000);

System.out.println(fees.get("Java"));
System.out.println(fees.get("Python"));
System.out.println(fees.getOrDefault("Python", 0));
System.out.println(fees.containsKey("SQL") + " " + fees.size());

for (Map.Entry<String, Integer> e : fees.entrySet()) System.out.println(e.getKey() + " costs " + e.getValue());
```

A key exists only once. Putting it again replaces the value.

### Counting, the short way
Counting things is perhaps the most common job for a map:

```run
String text = "java sql java spring sql java";
Map<String, Integer> count = new TreeMap<>();
for (String w : text.split(" ")) count.merge(w, 1, Integer::sum);
System.out.println(count);
```

`merge` says: if the key is new, put 1. If not, add 1 to what's there.

### Grouping, the short way
```run
record Student(String name, String city) {}
List<Student> all = List.of(new Student("Asha", "Indore"), new Student("Ravi", "Bhopal"), new Student("Neha", "Indore"));

Map<String, List<String>> byCity = new TreeMap<>();
for (Student s : all) byCity.computeIfAbsent(s.city(), c -> new ArrayList<>()).add(s.name());
System.out.println(byCity);
```

`computeIfAbsent` gives you the list for this city, and makes an empty one first if there is none.

| Method | Does |
|---|---|
| `getOrDefault(k, d)` | the value, or d |
| `putIfAbsent(k, v)` | puts only if it's new |
| `computeIfAbsent(k, f)` | the value, made by f if it's new |
| `merge(k, v, f)` | puts v, or joins old and new with f |
| `entrySet()`, `keySet()`, `values()` | for going through it |

## The trick that makes pages fast
You have 5,000 payments and 5,000 students, and you want the name on each payment. With a loop in a loop:

```run
int students = 5_000, payments = 5_000;
long slow = (long) students * payments / 2;
long fast = students + payments;
System.out.printf("two loops: about %,d comparisons%n", slow);
System.out.printf("with a map: about %,d steps%n", fast);
```

First put one side into a map by id, and then each question is answered at once:

```run
record Student(int id, String name) {}
record Payment(int studentId, int amount) {}
List<Student> students = List.of(new Student(1, "Asha"), new Student(2, "Ravi"));
List<Payment> payments = List.of(new Payment(2, 8000), new Payment(1, 4000), new Payment(2, 500));

Map<Integer, Student> byId = new HashMap<>();
for (Student s : students) byId.put(s.id(), s);
for (Payment p : payments) System.out.println(byId.get(p.studentId()).name() + " paid " + p.amount());
```

This one trick solves a surprising number of interview questions, and of slow pages.

## Sets: is it there, yes or no?
A `HashSet` is a `HashMap` that only uses the keys. `add` tells you whether it was new:

```run
Set<String> seen = new HashSet<>();
for (String email : List.of("asha@x.in", "ravi@x.in", "asha@x.in")) {
    System.out.println(email + (seen.add(email) ? " is new" : " was here before"));
}

Set<String> java = new TreeSet<>(Set.of("Asha", "Ravi", "Neha")), sql = Set.of("Ravi", "Neha", "Om");
Set<String> both = new TreeSet<>(java);
both.retainAll(sql);
Set<String> onlyJava = new TreeSet<>(java);
onlyJava.removeAll(sql);
System.out.println("both: " + both + ", only Java: " + onlyJava);
```

@art venn
{"items":[["retainAll","inner","In both"],["addAll","full","In one or the other"],["removeAll","leftonly","Only in the first"]]}
The same three pictures as joins in SQL.
@end

## Which one?
@art family
{"items":[["HashMap, HashSet","Quickest","No order at all","your first choice"],["LinkedHashMap, LinkedHashSet","Remembers the order","The way you put things in","for JSON, for menus"],["TreeMap, TreeSet","Always sorted","A bit slower","for ranges and reports"],["ConcurrentHashMap","For many threads","No order","for caches. Chapter 15"]]}
There is also EnumMap for enum keys, which is tiny and very quick.
@end

A `TreeMap` keeps its keys in a balanced tree. It's the same idea as guessing a number: smaller goes left, larger goes right.

@art binary
{"nodes":["60","33","75","0","45","70","90"],"path":[0,2,5]}
Looking for 70: 60, then 75, then 70. Three steps for seven keys, and only about 20 for a million.
@end

Because it's sorted, it can answer questions a HashMap can't, such as "the next one below 78":

```run
TreeMap<Integer, String> grades = new TreeMap<>(Map.of(0, "Fail", 33, "C", 60, "B", 75, "A", 90, "A+"));
for (int marks : List.of(78, 33, 12, 95)) System.out.println(marks + " -> " + grades.floorEntry(marks).getValue());
System.out.println(grades.headMap(60));
```

No long `if else` chain. And a new grade is a new row, not new code.

## A cache in five lines
A `LinkedHashMap` can throw away the entry that nobody used for the longest time:

```run
class Cache<K, V> extends LinkedHashMap<K, V> {
    private final int most;
    Cache(int most) { super(16, 0.75f, true); this.most = most; }
    @Override protected boolean removeEldestEntry(Map.Entry<K, V> e) { return size() > most; }
}

Cache<String, String> c = new Cache<>(2);
c.put("java", "page 1");
c.put("sql", "page 2");
c.get("java");
c.put("spring", "page 3");
System.out.println(c.keySet());
```

It's called an **LRU cache** (least recently used) and is a favourite in interviews. "sql" had to go, because "java" was just used.

### A "stupid" question: how can it find something without looking?
It calculates where it must be. Like your shoes: you don't search the house for them, you know the shelf. The `hashCode` is the number of the shelf.

## Check yourself
::: ask Explain how `HashMap.get` works.
It takes the key's `hashCode`, folds it into a bucket number, goes to that bucket and compares the entries there with `equals`. On average that's constant time.
:::
::: ask What happens with two keys that have the same hash code?
They share a bucket. Both are kept, one after the other, and `equals` tells them apart. Many in one bucket become a tree.
:::
::: ask May a key be null?
In a `HashMap` yes, one. In a `TreeMap`, a `ConcurrentHashMap` and `Map.of`, no.
:::
::: try In a list of numbers, find two that add up to a target, with only one loop.
For each number `n`, ask a `HashSet` whether it has seen `target - n`. If yes, you're done. If not, add `n`. That's the famous Two Sum.
:::

::: remember
hashCode finds the bucket, equals finds the key. A map turns a slow search into one step.
:::
