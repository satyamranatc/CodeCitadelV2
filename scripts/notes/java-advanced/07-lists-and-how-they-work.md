# Lists and How They Work
> The collections family, ArrayList from the inside, why LinkedList is rarely the answer, safe removing, and lists that can't be changed.
---
## Why not just an array?
An array has a fixed size. You must know on Monday how many students will come on Friday. A **collection** grows by itself, and brings ready methods for searching, sorting and removing.

@art graph
{"nodes":["Iterable","Collection","Map (a family of its own)","List: in order","Set: no doubles","Queue: who is next?"],"links":[[0,1,""],[1,3,""],[1,4,""],[1,5,""]]}
Three kinds of collection, and the Map next to them. Almost all you need is here.
@end

| Question | Take |
|---|---|
| Is the order important, are doubles fine? | `List` |
| Is it important that each is there only once? | `Set` |
| Do I look things up by a name or an id? | `Map` |
| Do I work through things one by one? | `Queue` or `Deque` |

Write the interface on the left, and the real class on the right: `List<String> names = new ArrayList<>();`. Then you can change your mind later in one place. You know this idea from chapter 1.

## Everyday work with a list
```run
List<String> names = new ArrayList<>();
names.add("Asha");
names.add("Ravi");
names.add(0, "Meera");
System.out.println(names);
System.out.println(names.get(1) + ", " + names.size() + ", " + names.contains("Ravi"));
names.set(1, "Neha");
names.remove("Ravi");
System.out.println(names + " " + names.indexOf("Zoya"));
```

`contains`, `indexOf` and `remove(object)` all use `equals`. That's why the chapter about it came first.

## ArrayList from the inside
There is no magic. An `ArrayList` is an ordinary array with some room to spare, and a counter.

@art cells
{"items":[{"name":"size 3, room for 5","cells":["Asha","Ravi","Neha","-","-"],"note":"add at the end: just put it into the next free place"},{"name":"add(0, \"Om\")","cells":["Om","Asha","Ravi","Neha","-"],"hot":[0],"note":"add at the front: everybody must move one place"}]}
At the end it's quick. At the front it gets slower the longer the list is.
@end

When the room is full, it makes a new array that is half as large again, and copies everything over. Let's build a tiny one to see it:

```run
class MyList {
    private Object[] box = new Object[2];
    private int size = 0;
    void add(Object x) {
        if (size == box.length) {
            box = Arrays.copyOf(box, box.length + Math.max(1, box.length / 2));
            System.out.println("  full, moving to a box of " + box.length);
        }
        box[size++] = x;
    }
    Object get(int i) { return box[Objects.checkIndex(i, size)]; }
}

MyList list = new MyList();
for (String s : List.of("a", "b", "c", "d", "e")) { System.out.println("add " + s); list.add(s); }
System.out.println(list.get(4));
```

If you know that 10,000 rows are coming, say so: `new ArrayList<>(10_000)`. Then it never has to move.

### Big O, in plain words
How does the work grow when the list grows?

| | Say | With 10 times as many things |
|---|---|---|
| `get(i)` | O(1), constant | the same work |
| `add` at the end | O(1) on average | the same work |
| `contains`, `add(0, x)`, `remove(0)` | O(n) | 10 times the work |
| sorting | O(n log n) | a bit more than 10 times |
| a loop in a loop | O(n²) | 100 times the work |

@art curve
{"x":"how many things","y":"how much work","lines":[{"name":"O(1)","points":[[0,6],[50,6],[100,6]]},{"name":"O(n)","tone":"gold","points":[[0,2],[50,24],[100,46]]},{"name":"O(n²)","tone":"danger","points":[[0,2],[30,10],[60,38],[90,86]]}]}
With ten students all three look the same. With a lakh, the red one is why the page never loads.
@end

## LinkedList: the theory and the truth
In a `LinkedList`, each thing sits in its own little object that knows the next and the one before.

@art chain
{"nodes":["Asha","Ravi","Neha","Om"],"both":true}
To reach number 3, you must walk past 0, 1 and 2.
@end

Books say: "LinkedList is faster for inserting in the middle." But first you must *walk* there. And the objects lie scattered in memory, while an array lies in one piece, which processors love. In practice `ArrayList` wins nearly always. For a queue, `ArrayDeque` wins.

| | ArrayList | LinkedList |
|---|---|---|
| `get(5000)` | at once | walks 5,000 steps |
| add at the end | quick | quick |
| add at the front | moves everyone | quick |
| memory for each thing | little | several times as much |

::: ask So when do you take a LinkedList?
Honestly: almost never. Say that in an interview, with the reason, and you will sound like someone who has worked with it.
:::

## Going through a list
```run
List<String> names = List.of("Asha", "Ravi", "Neha");
for (int i = 0; i < names.size(); i++) System.out.print(i + ":" + names.get(i) + " ");
System.out.println();
for (String n : names) System.out.print(n + " ");
System.out.println();
names.forEach(n -> System.out.print(n.charAt(0) + " "));
System.out.println();
```

The for-each loop is the normal way. Behind it stands an **Iterator**, a finger that moves along: `hasNext()`, `next()`.

### Removing while looping
Everyone does this once:

```run fails
List<Integer> marks = new ArrayList<>(List.of(82, 30, 25, 91));
for (Integer m : marks) {
    if (m < 33) marks.remove(m);
}
```

The list changed under the finger. Java notices and throws a `ConcurrentModificationException`, although there is only one thread. This is how it's done:

```run
List<Integer> marks = new ArrayList<>(List.of(82, 30, 25, 91));
marks.removeIf(m -> m < 33);
System.out.println(marks);
```

::: mistake
`list.remove(1)` on a `List<Integer>`. Do you mean the *place* 1 or the *number* 1? Java takes the place. For the number, write `list.remove(Integer.valueOf(1))`.
:::

## Lists that can't be changed
```run fails
List<String> days = List.of("Monday", "Tuesday");
days.add("Sunday");
```

| Made with | Can you add? | Can you set? | null allowed? |
|---|---|---|---|
| `new ArrayList<>()` | yes | yes | yes |
| `List.of(...)` | no | no | no |
| `Arrays.asList(...)` | no | yes | yes |
| `Collections.unmodifiableList(x)` | no, but it shows changes of x | no | yes |
| `List.copyOf(x)` | no, it's a real copy | no | no |
| `stream.toList()` | no | no | yes |

`UnsupportedOperationException` has no message, so remember this table. And there is a good reason for such lists: if a method gives away its inner list, anyone can change it.

```run
class Batch {
    private final List<String> students = new ArrayList<>();
    void join(String s) { if (students.size() >= 2) throw new IllegalStateException("Batch is full"); students.add(s); }
    List<String> students() { return List.copyOf(students); }
}

Batch b = new Batch();
b.join("Asha");
b.join("Ravi");
try { b.students().add("the third one"); } catch (UnsupportedOperationException e) { System.out.println("Not through the window!"); }
try { b.join("the third one"); } catch (IllegalStateException e) { System.out.println(e.getMessage()); }
```

::: class
You invite guests into your living room, and you don't hand them the key to your safe. `List.copyOf` shows them a photo of what's inside.
:::

## In Spring Boot
`repository.findAll()` gives you a `List`. Three habits for later:

- Return an **empty list**, never `null`. Then nobody has to check.
- Never load a whole table because it's easy. Ask for a page of 20.
- Two loops inside each other over database rows are the usual reason for a slow page. Put one side into a map first. That's the next chapter.

### A "stupid" question: I removed items in the loop and it exploded. Why?
You're counting people in a queue, and somebody leaves while you count. Now you don't know any more where you were. Java prefers to stop. Say `removeIf`, and it does both properly.

## Check yourself
::: ask How does an ArrayList grow?
It's an array inside. When it's full, it makes one that is 1.5 times as large and copies everything. So a single `add` can be slow, but on average it's constant.
:::
::: ask Why does the for-each loop fail when you remove something?
The iterator remembers how often the list was changed. When the number isn't what it expects, it stops, because it might skip things. Use `removeIf`.
:::
::: try Write a method that returns a new list without doubles, in the first order.
`return new ArrayList<>(new LinkedHashSet<>(list));`. One line, and the next chapter explains why it works.
:::

::: remember
Say `List`, make an `ArrayList`. Reading by place is quick, searching is slow. Give away copies.
:::
