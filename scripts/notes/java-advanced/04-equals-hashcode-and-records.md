# equals, hashCode, Wrappers and Records
> When two objects are the same, why equals and hashCode belong together, the Integer trap at 128, and how a record writes it all for you.
---
## Two students, one Asha?
```run
class Student {
    int id; String name;
    Student(int id, String name) { this.id = id; this.name = name; }
}

Student a = new Student(1, "Asha");
Student b = new Student(1, "Asha");
System.out.println(a.equals(b));
System.out.println(new HashSet<>(List.of(a, b)).size());
```

For you they're the same. For Java they aren't. Every class silently extends `Object`, and the `equals` from there only does `==`.

@art heap
{"stack":[["a",0],["b",1]],"heap":[["Student","id 1","name \"Asha\""],["Student","id 1","name \"Asha\""]]}
Two objects with the same contents. `==` sees two boxes.
@end

That matters a lot in web apps. The same student is loaded from the database twice, and your list says "not found", although you see them standing there.

## What every object has
| Method of Object | What it does if you don't write it |
|---|---|
| `toString()` | the class name and a strange number, like `Student@1b6d3586` |
| `equals(o)` | true only for the very same object |
| `hashCode()` | a number made for this object |
| `getClass()` | what it really is |

Let's write them properly:

```run
class Student {
    private final int id; private final String name;
    Student(int id, String name) { this.id = id; this.name = name; }

    @Override public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Student other)) return false;
        return id == other.id && Objects.equals(name, other.name);
    }
    @Override public int hashCode() { return Objects.hash(id, name); }
    @Override public String toString() { return "Student " + id + " " + name; }
}

Student a = new Student(1, "Asha"), b = new Student(1, "Asha");
System.out.println(a.equals(b));
Set<Student> room = new HashSet<>();
room.add(a);
room.add(b);
System.out.println(room);
System.out.println(a.hashCode() == b.hashCode());
```

`instanceof Student other` checks and gives you a ready variable in one go. And `Objects.equals` is safe when one side is null.

## The promise between equals and hashCode
**If two objects are equal, they must have the same hash code.** Not the other way round: two different objects may share one by chance.

Why? Because `HashMap` and `HashSet` look for things in two steps:

@art flow
{"items":[["1. hashCode: which drawer?","Quick. Only one drawer is opened"],["2. equals: which one in the drawer?","Compares only the few things in there"]]}
With a wrong hash code it opens the wrong drawer, and never gets to step two.
@end

Break the promise and see:

```run
class Seat {
    final int n;
    Seat(int n) { this.n = n; }
    @Override public boolean equals(Object o) { return o instanceof Seat s && s.n == n; }
    // hashCode forgotten
}

Set<Seat> taken = new HashSet<>();
taken.add(new Seat(7));
System.out.println(new Seat(7).equals(new Seat(7)));
System.out.println("Seat 7 taken? " + taken.contains(new Seat(7)));
```

They are equal, and the set still can't find it. Two people will get seat 7.

::: class
A library where each book has a shelf number. You calculate "shelf 12", walk there, and look through a few books. Now imagine two copies of the same book whose numbers come out different. You stand at shelf 12, it's on shelf 40, and you swear the library doesn't have it.
:::

::: mistake
Putting a field into `hashCode` that changes later. You put a student into a `HashSet`, then change the name. The object now belongs in another drawer but still lies in the old one. It's lost, and you can't even remove it. Use fields that never change.
:::

## Records: all of it in one line
Since Java 16 you write this:

```run
record Student(int id, String name) {}

Student a = new Student(1, "Asha"), b = new Student(1, "Asha");
System.out.println(a);
System.out.println(a.equals(b));
System.out.println(a.name());
System.out.println(new HashSet<>(Arrays.asList(a, b)).size());
```

From that one line you get private final fields, the constructor, the getters `id()` and `name()`, and `equals`, `hashCode` and `toString`. A record can't be changed after it's made.

### With a check
The short constructor without brackets is for checking and tidying:

```run
record Course(String name, int fee) {
    Course {
        if (fee < 0) throw new IllegalArgumentException("The fee can't be below zero: " + fee);
        name = name.strip();
    }
    String label() { return name + " (₹" + fee + ")"; }
    Course withFee(int f) { return new Course(name, f); }
}

Course java = new Course(" Java ", 15000);
System.out.println(java.label());
System.out.println(java.withFee(12000).label());
System.out.println(java.label());
```

You don't change a record. You make a new one with one thing different.

### Record or class?
@art compare
{"left":{"title":"Class","sub":"Something that lives and changes","points":["A bank account","Can extend other classes","Database entities for JPA","Services with a job to do"]},"right":{"title":"Record","sub":"Something that just carries data","points":["What comes in from a form","What goes out as JSON","A key for a map","A row of a report"]}}
In Spring Boot, records are the natural choice for DTOs: data on its way in or out.
@end

JPA entities must stay classes, because Hibernate needs an empty constructor and fields it can set later.

## int and Integer
A list can't hold an `int`, only objects. So every simple type has a **wrapper**: `Integer`, `Double`, `Boolean`, `Long`. Java changes one into the other by itself, which is called **autoboxing**.

```run
Integer a = 127, b = 127;
Integer c = 128, d = 128;
System.out.println(a == b);
System.out.println(c == d);
System.out.println(c.equals(d));
```

A classic. Java keeps ready-made Integers from -128 to 127 and hands out the same ones. From 128 on, you get new objects. So with `==` the bug only shows itself at user number 128. Use `equals`.

@art heap
{"stack":[["a",0],["b",0],["c",1],["d",2]],"heap":[["127","kept ready, shared"],["128","new"],["128","another new one"]]}
In a test with ids 1, 2 and 3 you would never notice.
@end

### null hides in a wrapper
```run fails
Map<String, Integer> marks = new HashMap<>();
marks.put("Asha", 82);
int ravi = marks.get("Ravi");
```

There is no Ravi, so `get` gives `null`, and `null` can't become an `int`. Use `marks.getOrDefault("Ravi", 0)`.

In entities, an id is usually a `Long`, not a `long`. Then `null` can honestly mean: not saved yet.

## Copies: shallow and deep
```run
List<String> original = new ArrayList<>(List.of("SQL", "Java"));
List<String> same = original;
List<String> copy = new ArrayList<>(original);
original.add("Spring");
System.out.println("same: " + same);
System.out.println("copy: " + copy);
```

`same = original` copies only the arrow, not the list. `new ArrayList<>(original)` makes a second list, but the objects *inside* are still shared. That's a **shallow** copy. If the things inside can't change, like strings and records, that is all you need.

### A "stupid" question: why can't Java see that both are Asha?
Are they? In your school there may be two girls called Asha. Java can't know what makes a person the same for *you*. The number? The email? So it asks you to write it down.

## Check yourself
::: ask Two objects have the same hash code. Are they equal?
Not necessarily. There are about 4 billion hash codes and endlessly many objects. "Aa" and "BB" share one, for example. Only `equals` decides.
:::
::: ask You override `equals` and forget `hashCode`. What breaks?
Everything that uses hashing: `HashSet` keeps doubles, and `HashMap.get` doesn't find keys that are there.
:::
::: ask Is this record unchangeable? `record Batch(String name, List<String> students) {}`
Not completely. The field can't point to another list, but someone can still call `students().add(...)`. Write `students = List.copyOf(students);` in the short constructor.
:::
::: try Make a record `Money(long paise)` with a method `plus` and a `toString` that shows rupees.
`Money plus(Money m) { return new Money(paise + m.paise); }` and `public String toString() { return "₹%d.%02d".formatted(paise / 100, paise % 100); }`.
:::

::: remember
Equal objects must have equal hash codes. Override both or neither. For data, write a record.
:::
