# Exceptions
> What happens when something goes wrong, the family of errors, when to catch and when to let go, your own exceptions, and how Spring turns them into answers for the browser.
---
## When a step can't be done
The file isn't there. The database is asleep. Someone typed "twelve" as their age. A method that can't do its job must say so. In Java it *throws* an **exception**, an object that describes the trouble.

```run fails
static int fee(String text) { return Integer.parseInt(text); }
static int total(String a, String b) { return fee(a) + fee(b); }

System.out.println(total("8000", "4000"));
System.out.println(total("8000", "four thousand"));
```

Nobody caught it, so the program ended. The exception fell from `parseInt` to `fee`, to `total`, to `main`, and out.

@art graph
{"nodes":["main calls total","total calls fee","fee calls parseInt","parseInt throws"],"links":[[0,1,""],[1,2,""],[2,3,""],[3,0,"falls back until caught"]]}
It walks back through everyone who was waiting, and asks each: can you handle this?
@end

## Reading a stack trace
Beginners see 60 red lines and panic. You need three things from it:

@art flow
{"items":[["The first line","What happened, and the message. NumberFormatException: For input string: \"four thousand\""],["The first line with your package","Not java.base and not org.springframework. That's where to look"],["The last “Caused by:”","In Spring, one exception is wrapped in another, several times. The deepest one is the real reason"]]}
Start at the first line, then jump to the last “Caused by”.
@end

## The family
@art graph
{"nodes":["Throwable","Error","Exception","Out of memory, stack full","Runtime Exception","IOException, SQLException"],"links":[[0,1,""],[0,2,""],[1,3,""],[2,4,"unchecked"],[2,5,"checked"]]}
Errors are for the JVM. You work with the right side.
@end

| | Checked | Unchecked |
|---|---|---|
| Extends | `Exception` | `RuntimeException` |
| The compiler | forces you to catch or declare it | says nothing |
| Meant for | trouble from outside: files, network | mistakes in the program or in the input |
| Examples | `IOException`, `SQLException` | `NullPointerException`, `IllegalArgumentException` |

```run fails
import java.nio.file.*;

static String read() { return Files.readString(Path.of("fees.txt")); }

System.out.println(read());
```

This one doesn't even compile. `readString` says it may throw an `IOException`, and the compiler wants to know what you will do about it: `try`, or `throws`.

## try, catch, finally
```run
static void pay(String text) {
    try {
        int amount = Integer.parseInt(text);
        System.out.println("Each pays " + 1000 / amount);
    } catch (NumberFormatException e) {
        System.out.println("Please type a number, not \"" + text + "\"");
    } catch (ArithmeticException e) {
        System.out.println("Zero people can't pay. " + e.getMessage());
    } finally {
        System.out.println("-- done --");
    }
}

pay("4");
pay("four");
pay("0");
```

The first `catch` that fits is taken. `finally` runs in every case. Put the special ones first and the general ones last.

### try-with-resources
Files, database connections and sockets must be closed, even when something fails. If you forget, the app works for two days and then stops, because all the connections are taken. Let Java close them:

```run
class Connection implements AutoCloseable {
    Connection() { System.out.println("open"); }
    void query(String q) { if (q.isEmpty()) throw new IllegalStateException("empty query"); System.out.println("ran " + q); }
    @Override public void close() { System.out.println("closed"); }
}

try (Connection c = new Connection()) {
    c.query("SELECT 1");
    c.query("");
} catch (IllegalStateException e) {
    System.out.println("caught: " + e.getMessage());
}
```

It was closed *before* the catch. Anything that is `AutoCloseable` can stand in those brackets.

## Your own exceptions
`RuntimeException("error")` helps nobody. A name of its own says what happened:

```run
class StudentNotFound extends RuntimeException {
    StudentNotFound(int id) { super("There is no student with id " + id); }
}

Map<Integer, String> students = Map.of(1, "Asha", 2, "Ravi");
IntFunction<String> find = id -> {
    String s = students.get(id);
    if (s == null) throw new StudentNotFound(id);
    return s;
};

System.out.println(find.apply(1));
try { find.apply(9); } catch (StudentNotFound e) { System.out.println(e.getMessage()); }
```

In web backends, extend `RuntimeException`. Checked ones would have to be declared in every method on the way up.

### Keep the cause
When you turn one exception into another, hand over the old one:

```run
class ImportFailed extends RuntimeException {
    ImportFailed(String message, Throwable cause) { super(message, cause); }
}

try {
    try { Integer.parseInt("abc"); }
    catch (NumberFormatException e) { throw new ImportFailed("Row 14 of the fee sheet", e); }
} catch (ImportFailed e) {
    System.out.println(e.getMessage());
    System.out.println("Caused by: " + e.getCause().getMessage());
}
```

Without `e` at the end, the real reason is gone for ever, and you will search for it at midnight.

## The worst line in Java
```java
try {
    saveFee(student);
} catch (Exception e) {
}
```

::: mistake
An empty catch. The fee wasn't saved, nobody knows, and the student has paid. Either you can do something useful about it, or you let it fly. If you really want to ignore it, write down why.
:::

Three simple rules:

1. **Throw early.** Check at the door: `if (fee < 0) throw new IllegalArgumentException(...)`.
2. **Catch late.** Catch where somebody can decide what to do, often only at the very top.
3. **Log once.** Not in every layer, or one problem looks like five.

## What Spring does with it
In a Spring app you almost never write `try` in a controller. Exceptions fly up to *one* place that knows how to answer the browser:

@art talk
{"who":["Browser","Controller","Service","Advice"],"says":[[0,1,"GET /students/9"],[1,2,"find(9)"],[2,3,"throws NotFound"],[3,0,"404 + message"]]}
One class with `@RestControllerAdvice` turns every exception into a clean answer.
@end

```java
@RestControllerAdvice
class ErrorAdvice {
    @ExceptionHandler(StudentNotFound.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    Map<String, String> notFound(StudentNotFound e) { return Map.of("error", e.getMessage()); }
}
```

| Exception | Answer | Meaning |
|---|---|---|
| Bad input | 400 | You sent something wrong |
| Not signed in, not allowed | 401, 403 | Who are you? / Not for you |
| Not found | 404 | It doesn't exist |
| Anything else | 500 | Our fault. Show a friendly text, log the details |

One more thing that surprises people: `@Transactional` undoes your database changes for a `RuntimeException`, but by default *not* for a checked one. Another reason to use unchecked exceptions.

::: class
A waiter drops a plate. He doesn't stop and hold a meeting in the middle of the restaurant. He tells the manager, and the manager speaks to the guest. One person knows how to apologise properly. That's the advice class.
:::

### A "stupid" question: an exception is an error, so why do I have to throw one myself?
Because staying silent is worse. If somebody pays in minus 500 rupees, you want to stop *here*, with a clear sentence, and not find a strange balance three weeks later.

## Check yourself
::: ask Checked or unchecked: what is the difference in one sentence?
The compiler forces you to catch or declare a checked one, and leaves you alone with an unchecked one, which extends `RuntimeException`.
:::
::: ask `throw` and `throws`?
`throw` throws one now. `throws` stands in the method's head and warns the caller that it might happen.
:::
::: ask Does `finally` run if there is a `return` in `try`?
Yes. It runs just before the method really returns. Never put a `return` into `finally`, because it would swallow the exception.
:::
::: try Write `parseAge(String)`. It should throw an `IllegalArgumentException` with a helpful message for letters, for negative numbers and for anything over 120.
Catch the `NumberFormatException`, throw your own with the old one as its cause, then check the range. Messages like "Age must be between 0 and 120, but was 340" save everybody time.
:::

::: remember
Throw early, catch late, log once, and never lose the cause.
:::
