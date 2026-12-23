# Lambdas and Functional Interfaces
> Handing over a piece of behaviour like a value: lambdas, method references, the four interfaces to know, and where Spring uses them.
---
## Passing a *what to do*
You can hand a method a number or a text. But can you hand it an *action*? "Here are the students. And this is how to check them."

Before Java 8 you needed a whole class for that. Look at the same thing three times:

```run
interface Check { boolean ok(int marks); }
static void show(List<Integer> list, Check check) {
    for (int m : list) if (check.ok(m)) System.out.print(m + " ");
    System.out.println();
}

List<Integer> marks = List.of(82, 30, 91, 55);
class Passed implements Check { public boolean ok(int m) { return m >= 33; } }

show(marks, new Passed());
show(marks, new Check() { public boolean ok(int m) { return m >= 60; } });
show(marks, m -> m >= 90);
```

A class with a name, a class without a name, and a **lambda**. The last one keeps only what matters: what comes in, an arrow, and what comes out.

@art tokens
{"unit":"part","lines":[{"name":"A lambda","items":[["m","comes in"],["->","becomes"],["m >= 90","comes out"]]}]}
Java knows from `Check` that m is an int and that the result must be a boolean.
@end

| Form | Example |
|---|---|
| One value | `m -> m * 2` |
| Nothing comes in | `() -> System.out.println("Hi")` |
| Two values | `(a, b) -> a + b` |
| Several lines | `m -> { int x = m + 5; return x; }` |

::: class
You go to a tailor. You don't send your whole family history. You say "a bit shorter, please". The tailor knows everything else. The lambda is that short sentence.
:::

## Functional interfaces
A lambda fits wherever an interface has exactly **one** abstract method. Such an interface is called functional. With `@FunctionalInterface` above it, the compiler makes sure it stays that way.

You rarely write your own, because Java has brought the important ones:

@art family
{"items":[["Predicate<T>","T in, boolean out","A question","m -> m >= 33"],["Function<T, R>","T in, R out","A change","s -> s.length()"],["Consumer<T>","T in, nothing out","An action","s -> print(s)"],["Supplier<T>","nothing in, T out","A source","() -> new Student()"]]}
Ask, change, use, make. Almost every lambda in Spring is one of these four.
@end

```run
Predicate<Integer> passed = m -> m >= 33;
Function<Integer, String> grade = m -> m >= 75 ? "A" : "B";
Consumer<String> print = s -> System.out.println("> " + s);
Supplier<List<Integer>> sample = () -> List.of(82, 30, 60);

for (int m : sample.get()) if (passed.test(m)) print.accept(m + " is " + grade.apply(m));
```

With two values there are `BiFunction`, `BiConsumer` and `BiPredicate`. When type in and type out are the same: `UnaryOperator` and `BinaryOperator`. And for plain numbers without boxes: `IntPredicate`, `IntFunction` and friends.

### Putting them together
```run
Predicate<String> notBlank = s -> !s.isBlank();
Predicate<String> isShort = s -> s.length() <= 8;
System.out.println(notBlank.and(isShort.negate()).test("Programming"));

Function<String, String> strip = String::strip;
Function<String, String> clean = strip.andThen(String::toLowerCase).andThen(s -> s.replace(" ", "-"));
System.out.println(clean.apply("  Java Advanced "));
```

@art pipe
{"items":[{"step":"strip","say":"first","things":["Java Advanced"]},{"step":"toLowerCase","say":"then","things":["java advanced"]},{"step":"replace","say":"then","things":["java-advanced"]}]}
Small functions, joined into a larger one, like pipes.
@end

## Method references: `::`
If a lambda only calls one method, you can name the method instead:

| Kind | Lambda | Reference |
|---|---|---|
| Static method | `s -> Integer.parseInt(s)` | `Integer::parseInt` |
| Method of what comes in | `s -> s.toUpperCase()` | `String::toUpperCase` |
| Method of a certain object | `s -> System.out.println(s)` | `System.out::println` |
| Constructor | `n -> new Student(n)` | `Student::new` |

```run
record Student(String name) {}
List<Student> list = Stream.of("asha", "ravi").map(String::toUpperCase).map(Student::new).toList();
list.forEach(System.out::println);
```

Use whichever reads better. A lambda is not worse.

## What a lambda may see
A lambda can use variables from around it, but only ones that never change:

```run fails
int total = 0;
List.of(82, 91).forEach(m -> total += m);
System.out.println(total);
```

**Effectively final** means: you could write `final` in front of it and nothing would break. The reason: the lambda may run much later, perhaps in another thread, when `total` is long gone. Take a stream with `sum()` instead. It's in the next chapter.

::: mistake
Getting around the rule with `int[] total = {0};`. It compiles, and with several threads it counts wrong. When the compiler stops you here, it has a good reason.
:::

## Behaviour in a map
Lambdas are values, so they can stand in a map. Goodbye, long `switch`:

```run
Map<String, IntBinaryOperator> keys = new LinkedHashMap<>();
keys.put("+", (a, b) -> a + b);
keys.put("-", (a, b) -> a - b);
keys.put("x", (a, b) -> a * b);

for (var e : keys.entrySet()) System.out.println("6 " + e.getKey() + " 3 = " + e.getValue().applyAsInt(6, 3));
```

A new key is one new line. This is the **strategy pattern**, and it used to need a class for each.

## Doing it later
A `Supplier` isn't run until somebody asks. That saves work:

```run
static String slowName() { System.out.println("  (asking the database)"); return "unknown"; }

Optional<String> name = Optional.of("Asha");
System.out.println(name.orElse(slowName()));
System.out.println(name.orElseGet(() -> slowName()));
```

`orElse` had already asked the database, although nobody needed the answer. `orElseGet` asks only when it must.

## Where you'll meet them in Spring
```java
http.authorizeHttpRequests(auth -> auth
    .requestMatchers("/login").permitAll()
    .anyRequest().authenticated());

Student s = repository.findById(id).orElseThrow(() -> new StudentNotFound(id));
```

The first hands Spring Security a `Customizer`, a kind of `Consumer`: "Here is the setting, do what you want with it." The second is a `Supplier`: the exception is only made if it's needed.

### A "stupid" question: is a lambda only a shorter way of writing?
At first, yes. The real step is another one: you can now hand over *work* the way you hand over a number. "Here's the list, and here's what you do with each one."

## Check yourself
::: ask What is a functional interface?
An interface with exactly one abstract method. It may have `default` and `static` methods as well. A lambda becomes an object of it.
:::
::: ask Which one fits: something that takes a Student and returns nothing?
`Consumer<Student>`. For example, sending a message.
:::
::: ask What does `Comparator.comparing(Student::name)` receive?
A `Function<Student, String>` that takes the thing to compare out of each student. It returns a `Comparator`.
:::
::: try Write a method `retry(int times, Supplier<T> job)` that tries again when an exception is thrown.
`for (int i = 1; ; i++) { try { return job.get(); } catch (RuntimeException e) { if (i == times) throw e; } }`. You've just built the idea behind Spring's `@Retryable`.
:::

::: remember
Predicate asks, Function changes, Consumer uses, Supplier makes. One abstract method, and a lambda fits.
:::
