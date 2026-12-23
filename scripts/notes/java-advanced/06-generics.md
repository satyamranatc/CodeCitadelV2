# Generics
> What the angle brackets mean, how to write your own generic class and method, what extends and super do inside them, and how to read Spring's long types.
---
## Life before generics
Until Java 5, a list took anything. You found out what was in it when the program crashed.

```run fails
List names = new ArrayList();
names.add("Asha");
names.add(42);
for (Object o : names) System.out.println(((String) o).length());
```

With `<String>` the compiler watches the door:

```run fails
List<String> names = new ArrayList<>();
names.add("Asha");
names.add(42);
```

The same mistake, but found before anyone could use the program. That's all generics are for: **move mistakes from running to compiling**.

@art compare
{"left":{"title":"List","sub":"A box without a label","points":["Anything goes in","You must cast when taking out","Crashes in front of the user"]},"right":{"title":"List<String>","sub":"A box with a label","points":["Only strings go in","Strings come out, no cast","The compiler complains to you"]}}
The label costs nothing at run time.
@end

## Your own generic class
A web backend answers every question in the same wrapping: did it work, the data, a message. The data is different each time. So we leave a gap, and call it `T`:

```run
record Answer<T>(boolean ok, T data, String message) {
    static <T> Answer<T> of(T data) { return new Answer<>(true, data, null); }
    static <T> Answer<T> failed(String why) { return new Answer<>(false, null, why); }
}

Answer<String> a = Answer.of("Asha");
Answer<List<Integer>> b = Answer.of(List.of(82, 91));
Answer<String> c = Answer.failed("No such student");

System.out.println(a.data().toUpperCase());
System.out.println(b.data().get(1) + 1);
System.out.println(c);
```

@art graph
{"nodes":["Answer<T>","Answer<String>","Answer<List<…>>","data() gives a String","data() gives a list"],"links":[[0,1,"T = String"],[0,2,"T = List<Integer>"],[1,3,""],[2,4,""]]}
One recipe, filled in differently. `T` is a gap in a form.
@end

The letters are only a habit: `T` for a type, `E` for an element, `K` and `V` for key and value, `ID` for an id.

## A generic method
Put the `<T>` in front of the return type:

```run
static <T> T firstOr(List<T> list, T other) { return list.isEmpty() ? other : list.get(0); }

System.out.println(firstOr(List.of("Asha", "Ravi"), "nobody"));
System.out.println(firstOr(new ArrayList<Integer>(), 0));
```

Java works out from the arguments what `T` is.

## A generic interface, exactly like Spring Data
This is worth a slow look. Spring Data has one interface for all tables. Let's write a small copy:

```run
interface Repository<T, ID> {
    T save(ID id, T thing);
    Optional<T> findById(ID id);
    List<T> findAll();
}

class MemoryRepository<T, ID> implements Repository<T, ID> {
    private final Map<ID, T> rows = new LinkedHashMap<>();
    public T save(ID id, T thing) { rows.put(id, thing); return thing; }
    public Optional<T> findById(ID id) { return Optional.ofNullable(rows.get(id)); }
    public List<T> findAll() { return List.copyOf(rows.values()); }
}

record Student(String name, int marks) {}

Repository<Student, Long> students = new MemoryRepository<>();
students.save(1L, new Student("Asha", 82));
students.save(2L, new Student("Ravi", 67));
System.out.println(students.findAll());
System.out.println(students.findById(1L).map(Student::name).orElse("nobody"));
System.out.println(students.findById(9L).map(Student::name).orElse("nobody"));
```

In Spring you write only `interface StudentRepository extends JpaRepository<Student, Long> {}`. Now you can read that line: a repository of *students*, whose id is a *Long*.

## Not every type: bounds
Sometimes `T` must be able to do something. To find the largest, things must be comparable:

```run
static <T extends Comparable<T>> T largest(List<T> list) {
    T best = list.get(0);
    for (T x : list) if (x.compareTo(best) > 0) best = x;
    return best;
}

System.out.println(largest(List.of(67, 91, 82)));
System.out.println(largest(List.of("Ravi", "Asha", "Zoya")));
```

`T extends Comparable<T>` says: any type, as long as it can be compared with its own kind. For generics, `extends` is also used for interfaces.

## The surprise: List<Integer> is not a List<Number>
An `Integer` is a `Number`. So this should work, shouldn't it?

```run fails
static double sum(List<Number> list) { double s = 0; for (Number n : list) s += n.doubleValue(); return s; }

List<Integer> marks = List.of(82, 67);
System.out.println(sum(marks));
```

It doesn't, and for a good reason. If it were allowed, `sum` could put a `3.14` into your list of whole numbers.

::: class
A basket of apples is not a basket of fruit. You can take fruit *out* of it, that's true. But if I treat it as a fruit basket and put a banana *in*, your apple pie has a problem.
:::

The `?` helps. It means "some type that I don't know":

```run
static double sum(List<? extends Number> list) { double s = 0; for (Number n : list) s += n.doubleValue(); return s; }
static void addMarks(List<? super Integer> list) { list.add(82); list.add(67); }

System.out.println(sum(List.of(82, 67)));
System.out.println(sum(List.of(1.5, 2.5)));

List<Number> numbers = new ArrayList<>();
addMarks(numbers);
System.out.println(numbers);
```

@art compare
{"left":{"title":"? extends Number","sub":"You only take out","points":["A list of Number, or of any kind of Number","Everything you get is a Number","You can't add anything"]},"right":{"title":"? super Integer","sub":"You only put in","points":["A list of Integer, or of something above it","You can add Integers","What you get out is only an Object"]}}
Remember PECS: producer extends, consumer super.
@end

You will *read* this far more often than write it. When you see `Comparator<? super T>`, think: a comparator for T, or for something more general.

## Erasure: the labels fall off
The compiler checks everything and then throws the labels away. While running, a `List<String>` is just a `List`.

```run
List<String> a = new ArrayList<>();
List<Integer> b = new ArrayList<>();
System.out.println(a.getClass() == b.getClass());
```

That's why you can't write `new T()` or `if (x instanceof List<String>)`. And it's the reason for this strange thing that you'll meet with JSON:

```java
List<Student> list = mapper.readValue(json, new TypeReference<List<Student>>() {});
```

`List<Student>.class` doesn't exist. So Jackson uses a small trick to keep the label. Now you know why.

::: mistake
Switching off a warning with a plain `List` without brackets. Such a **raw type** turns all the checks off. If you really don't know the type, write `List<?>`.
:::

## Reading long types
Read from the outside to the inside, like unpacking a parcel:

@art nest
{"layers":[["An HTTP answer, with a status","ResponseEntity<…>"],["One page of results, with page numbers","Page<…>"],["The thing itself","StudentDto"]]}
`ResponseEntity<Page<StudentDto>>`: an answer that holds a page that holds students.
@end

### A "stupid" question: where does this T come from? Is it a class?
No, it's an empty name tag. "Type goes here." You could write `<Potato>`, and Java wouldn't mind. The rest of the world writes `T`, so do that.

## Check yourself
::: ask Why can't you write `List<int>`?
Because of erasure, everything inside must be an object. Use `List<Integer>`.
:::
::: ask What does `JpaRepository<Course, Long>` tell you?
The repository handles `Course` objects, and their id is a `Long`. So `findById` takes a `Long` and returns an `Optional<Course>`.
:::
::: try Write a generic `Pair<A, B>` as a record, with a method `swap()`.
`record Pair<A, B>(A first, B second) { Pair<B, A> swap() { return new Pair<>(second, first); } }`. Look at how the letters change places in the return type.
:::

::: remember
Generics are labels for the compiler. Take out: `extends`. Put in: `super`. Read long types from the outside in.
:::
