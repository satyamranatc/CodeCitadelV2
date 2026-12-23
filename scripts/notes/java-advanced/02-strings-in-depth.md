# Strings in Depth
> Why a String never changes, what the string pool is, the truth about == and equals, and the methods you will use every day in a web app.
---
## A web app is mostly text
A browser sends text. A database answers with text. JSON is text, and so are passwords, emails and error messages. If you are shaky with strings, you will be shaky everywhere.

A `String` is an object that holds a row of characters, each with a place that starts at 0.

@art cells
{"items":[{"name":"String city = \"Indore\"","cells":["I","n","d","o","r","e"],"hot":[0],"note":"length() is 6, so the last place is 5. charAt(6) is an error."}]}
Counting starts at 0, just like in arrays.
@end

```run
String city = "Indore";
System.out.println(city.length());
System.out.println(city.charAt(0));
System.out.println(city.substring(2, 5));
System.out.println(city.indexOf("ore"));
System.out.println(city.indexOf("xyz"));
```

`substring(2, 5)` starts at 2 and stops *before* 5. And `indexOf` says -1 when it finds nothing.

## A String never changes
This is the most important sentence of the chapter. A String is **immutable**. Every method that seems to change it gives you a *new* one.

```run
String name = "asha";
name.toUpperCase();
System.out.println(name);

name = name.toUpperCase();
System.out.println(name);
```

The first call made "ASHA", and nobody caught it. It fell on the floor.

@art heap
{"stack":[["name",1]],"heap":[["\"asha\"","still the same, now lonely"],["\"ASHA\"","a new object"]]}
The old text wasn't changed. The name now points to a new object.
@end

### Why did they do that?
- **Safe to share.** Ten threads can read the same String, and no one can spoil it.
- **Safe to check.** You check a file name or a web address, and nobody can change it after the check.
- **Good as a key.** A `HashMap` finds things by their hash. If a key could change, it would be lost.
- **Can be reused.** Which brings us to the pool.

## The string pool
When you write text in quotes, Java keeps one copy in a special place, the **string pool**. The next time you write the same text, you get the same object.

```run
String a = "java";
String b = "java";
String c = new String("java");

System.out.println(a == b);
System.out.println(a == c);
System.out.println(a.equals(c));
System.out.println(a == c.intern());
```

@art heap
{"stack":[["a",0],["b",0],["c",1]],"heap":[["\"java\"","in the string pool"],["\"java\"","a second object, made by new"]]}
a and b hold the same object. `new` insists on its own copy.
@end

`==` asks: is it the *same object*? `equals` asks: does it say the *same text*? `intern()` gives you the copy from the pool.

::: class
Two people with the same name. `equals` compares the name on the card. `==` asks whether it's the same person standing there.
:::

::: mistake
Comparing strings with `==`. In a small test it often works, because both come from the pool. Then the text arrives from a form or a database, and suddenly it's `false`. Always use `equals`.
:::

```run
String typed = new String("admin");
System.out.println(typed == "admin");
System.out.println("admin".equals(typed));

String nothing = null;
System.out.println("admin".equals(nothing));
```

Look at the last line: with the known text first, even `null` is no problem. `nothing.equals("admin")` would have stopped the program.

### How many objects?
A favourite interview question: how many objects does `new String("java")` make?

::: ask Think before you open it.
Up to two. One "java" in the pool, if it isn't there yet, because of the quotes. And always one more outside, because of `new`. In real code, don't write `new String("...")` at all.
:::

### What the compiler joins by itself
```run
String a = "hello";
String b = "hel" + "lo";
String part = "hel";
String c = part + "lo";
System.out.println(a == b);
System.out.println(a == c);
```

`"hel" + "lo"` is joined by the compiler, so it's the same pool text. With a variable in between, it's joined while the program runs, and that makes a new object.

## The methods of every day
| You want | Write |
|---|---|
| No spaces at the ends | `s.strip()` |
| Is there anything in it? | `s.isBlank()` (empty or only spaces) |
| Compare without caring about capitals | `s.equalsIgnoreCase(t)` |
| Starts with, ends with, contains | `startsWith`, `endsWith`, `contains` |
| Replace | `s.replace("a", "b")` |
| Cut into pieces | `s.split(",")` |
| Join pieces | `String.join(", ", list)` |
| Repeat | `"=".repeat(20)` |
| To text and back | `String.valueOf(5)`, `Integer.parseInt("5")` |

Let's use them for something real. A student fills in a form, badly:

```run
String raw = "  ASHA.Verma@Gmail.COM ";
String email = raw.strip().toLowerCase();
String user = email.substring(0, email.indexOf('@'));
String first = user.split("\\.")[0];
String nice = first.substring(0, 1).toUpperCase() + first.substring(1);

System.out.println(email);
System.out.println("Welcome, " + nice + "!");
```

Because every method returns a new String, you can put them in a chain, like beads on a thread.

Why `"\\."`? `split` takes a *pattern*, and in a pattern a dot means "any character". The backslashes say: I mean a real dot. More on that in the next chapter.

### strip or trim?
Both remove spaces at the ends. `trim()` is from the first days of Java and only knows old simple spaces. `strip()` came with Java 11 and knows all kinds. Use `strip`.

## Empty, blank and null
Three different things, and a web form can send you any of them:

@art heap
{"stack":[["a","null"],["b",0],["c",1]],"heap":[["\"\"","empty: length 0"],["\"   \"","blank: only spaces"]]}
`null` means there is no object at all. You can't ask it anything.
@end

```run
static boolean missing(String s) { return s == null || s.isBlank(); }

System.out.println(missing(null));
System.out.println(missing("   "));
System.out.println(missing("Asha"));
```

The order matters. `||` stops at the first `true`, so `isBlank()` is never called on `null`. In Spring you will write `@NotBlank` over a field, and it does exactly this check.

```run fails
String phone = null;
System.out.println(phone.length());
```

Read that message slowly. Modern Java tells you exactly *which* name was null.

## Letters are not bytes
Computers send bytes, not letters. So text must be translated, and both sides must use the same table. Today that table is **UTF-8**.

```run
import java.nio.charset.StandardCharsets;

for (String s : List.of("A", "é", "क", "😀")) {
    System.out.println(s + " length " + s.length() + ", bytes " + s.getBytes(StandardCharsets.UTF_8).length);
}
```

An emoji even has `length()` 2, because Java counts in units of 16 bits. So "at most 10 characters" can be a surprise for someone who loves emojis.

::: mistake
Seeing `à¤¨à¤®` instead of नम. The text is fine. Somebody read UTF-8 bytes with the wrong table. Say UTF-8 in every place: the file, the database, the web page.
:::

## Passwords and strings
Never print a password, and never save it as it is. It also shouldn't go into a log by accident through `toString()`. How to store one safely (with BCrypt) comes with Spring Security.

### A "stupid" question: why does == work for my strings, and sometimes not?
Because it asks: "Is it the *same object*?" Java shares texts that stand directly in your code, so it happens to be true. Text from a user is a new object, and it's false. `equals` asks what you mean.

## Check yourself
::: ask Why is String immutable? Give two reasons.
It can be shared between threads without danger, and it's a safe key for a `HashMap` because its hash never changes. The string pool also only works because of it.
:::
::: ask What does this print? `String s = "a"; s.concat("b"); System.out.println(s);`
`a`. `concat` returned a new String, "ab", and nobody kept it.
:::
::: try Write a method that says whether a word reads the same backwards, such as "Nitin", ignoring capitals.
Make it lowercase, then compare `charAt(i)` with `charAt(length - 1 - i)` for the first half. Or, in one line: `new StringBuilder(w).reverse().toString().equalsIgnoreCase(w)`. The next chapter explains that tool.
:::

::: remember
Strings never change. Methods return a new one, so catch it. Compare with `equals`, known text first.
:::
