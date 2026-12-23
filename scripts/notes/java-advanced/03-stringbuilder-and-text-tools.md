# StringBuilder, Formatting and Regex
> Building long text quickly, filling values into a sentence, text blocks for JSON and SQL, and patterns that check an email or find a number.
---
## The slow loop
Strings never change. So what happens here, 5 times?

```java
String all = "";
for (String n : names) all = all + n + ", ";
```

Each round makes a *new* String and copies everything so far into it.

@art cells
{"items":[{"name":"Round 1","cells":["A","-","-","-","-"],"hot":[0],"note":"copies 1"},{"name":"Round 2","cells":["A","B","-","-","-"],"hot":[0,1],"note":"copies 2"},{"name":"Round 3","cells":["A","B","C","-","-"],"hot":[0,1,2],"note":"copies 3, and so on"}]}
1 + 2 + 3 + … For 10,000 pieces that's about 50 million copies.
@end

```run
int n = 10_000;
long withPlus = 0;
for (int i = 1; i <= n; i++) withPlus += i;
System.out.println("with + in a loop: " + withPlus + " letters copied");
System.out.println("with a builder:   about " + 2 * n);
```

## StringBuilder: text you can change
A `StringBuilder` is a box with room to spare. You add to it, and nothing old is copied.

@art cells
{"items":[{"name":"A StringBuilder","cells":["A","s","h","a","-","-","-","-"],"hot":[0,1,2,3],"note":"length 4, with room for more. When it is full, it moves to a box about twice as large."}]}
That spare room is the whole secret.
@end

```run
StringBuilder sb = new StringBuilder();
for (String name : List.of("Asha", "Ravi", "Meera")) {
    if (!sb.isEmpty()) sb.append(", ");
    sb.append(name);
}
System.out.println(sb);
sb.insert(0, "Present: ").append(".");
System.out.println(sb);
System.out.println(sb.reverse());
```

`append` returns the builder itself, so calls can be chained. At the end, `toString()` gives you a normal String.

### Do I always need it?
No. `"Hello " + name + "!"` in one line is fine, because the compiler makes that quick. You need the builder when text grows **in a loop**.

### And StringBuffer?
@art compare
{"left":{"title":"StringBuffer","sub":"Java 1.0","points":["Every method is locked for threads","Slower for that reason","You'll meet it in old code"]},"right":{"title":"StringBuilder","sub":"Java 5 and later","points":["No locks","Quicker","What you use: one thread, one builder"]}}
The interview answer in one line: the same methods, but StringBuffer is synchronized.
@end

## Joining
For the most common case, a list with commas, you need no loop:

```run
List<String> names = List.of("Asha", "Ravi", "Meera");
System.out.println(String.join(", ", names));
System.out.println(names.stream().collect(Collectors.joining(", ", "[", "]")));
```

## Filling in values
`formatted` puts values into a sentence, each at its place:

```run
String name = "Asha";
int fee = 12000;
double percent = 87.456;
System.out.println("%s paid ₹%,d and got %.1f%%".formatted(name, fee, percent));
System.out.println("|%-10s|%8d|".formatted(name, fee));
System.out.println("Roll number %04d".formatted(27));
```

| Code | Means |
|---|---|
| `%s` | Anything, as text |
| `%d` | A whole number. `%,d` with commas, `%04d` with zeros in front |
| `%.2f` | Two places after the point |
| `%-10s` | Ten wide, pushed to the left |
| `%%` | A real percent sign |

::: mistake
Building SQL like this: `"SELECT * FROM users WHERE name = '%s'".formatted(name)`. If someone types `' OR '1'='1` as a name, they read your whole table. That's **SQL injection**. Formatting is for people to read, never for SQL. Chapter 22 shows the safe way.
:::

## Text blocks
Long text with quotes used to be ugly. Since Java 15, three quotes make it readable:

```run
String json = """
    {
      "name": "Asha",
      "course": "Java"
    }
    """;
System.out.println(json);
```

Java removes the spaces that all the lines share at the start, measured by the line that stands furthest to the left. You'll use text blocks for JSON in tests and for SQL in repositories.

## Regex: describe what you are looking for
"Is this a valid phone number?" You could count and compare for twenty lines. Or you describe its shape: *a digit from 6 to 9, and then nine more digits*.

```run
for (String p : List.of("9876543210", "12345", "98765 43210")) {
    System.out.println(p + " -> " + p.matches("[6-9]\\d{9}"));
}
```

@art tokens
{"unit":"part","lines":[{"name":"[6-9]\\d{9}","items":[["[6-9]","one of 6 to 9"],["\\d","a digit"],["{9}","nine times"]]}]}
Read a pattern from left to right, one piece after the other.
@end

| Piece | Means |
|---|---|
| `.` | any character |
| `\d` `\w` `\s` | a digit, a letter or digit or _, a space |
| `[abc]` `[^abc]` | one of these, none of these |
| `*` `+` `?` | none or more, one or more, perhaps one |
| `{2,5}` | two to five times |
| `^` `$` | the start, the end |
| `( )` | a group you can take out |

In Java text each `\` must be written twice: `"\\d"`.

### Finding and taking out
`matches` checks the *whole* text. To look inside a longer text, use `Pattern` and `Matcher`:

```run
import java.util.regex.*;

String mail = "Dear Ravi, invoice INV-2041 of ₹8000 is due. INV-2055 is paid.";
Pattern p = Pattern.compile("INV-(\\d+)");
Matcher m = p.matcher(mail);
while (m.find()) System.out.println(m.group() + " has number " + m.group(1));
System.out.println(mail.replaceAll("\\d", "*"));
```

`group()` is everything that was found, and `group(1)` is what the first brackets caught.

Compile a pattern once and keep it in a `static final` field. Compiling it again for each visitor is wasted work.

::: class
Regex is like describing a person at the railway station. "Red shirt, short hair, two bags." You don't need the name. But describe too loosely, and you take the wrong person home.
:::

### Don't overdo it
A perfect pattern for emails is longer than this page, and still wrong. Check that there is an `@` with something on both sides, and then send a message to it. If the person clicks the link, the address is right.

```run
Predicate<String> email = s -> s != null && s.matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+");
System.out.println(email.test("asha@mail.com"));
System.out.println(email.test("asha@mail"));
System.out.println(email.test("a sha@mail.com"));
```

## A real one: a web address from a title
Blogs turn "Java & Spring: What's New?" into `java-spring-whats-new`. It's called a **slug**:

```run
static String slug(String title) {
    return title.toLowerCase()
        .replaceAll("['’]", "")
        .replaceAll("[^a-z0-9]+", "-")
        .replaceAll("^-|-$", "");
}

System.out.println(slug("Java & Spring: What's New?"));
System.out.println(slug("  24 Chapters, One Goal! "));
```

### A "stupid" question: so is + for strings forbidden?
No! `"Hello " + name` is perfectly fine, and easier to read. Only in a loop that goes round thousands of times do you take the builder.

## Check yourself
::: ask Why is `+` in a loop slow, but `+` in one line not?
In a loop, each round makes a new String and copies all the old text. In one line the compiler joins all the parts in one go.
:::
::: ask What is the difference between `replace` and `replaceAll`?
Both replace every place. `replace` takes plain text, `replaceAll` takes a pattern. So `"a.b".replaceAll(".", "-")` gives `---`.
:::
::: try Count how often each word appears in a sentence, without caring about capitals.
Split with `"\\W+"`, then use a map: `map.merge(word, 1, Integer::sum)`. Chapter 8 explains `merge`.
:::

::: remember
One line: `+`. A loop: `StringBuilder`. A list: `String.join`. A shape: regex. SQL: none of these.
:::
