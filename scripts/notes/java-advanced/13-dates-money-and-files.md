# Dates, Money and Files
> Three things every web app handles and many get wrong: which date type to use, why 0.1 + 0.2 isn't 0.3, and reading and writing files safely.
---
## Dates: first ask what you mean
"The exam is on 5 March at 10." Is that a moment for the whole world, or what the clock on the wall says in Indore? Java has a type for each meaning.

@art family
{"items":[["LocalDate","A day","No time, no place","a birthday, a due date"],["LocalDateTime","Day and time on the wall","No place","a timetable in one city"],["Instant","A moment in the world","Always UTC","created at, paid at"],["ZonedDateTime","A moment, seen from a place","With its time zone","an online class for two countries"]]}
Choosing the right one solves most date bugs before they happen.
@end

```run
import java.time.*;
import java.time.format.*;
import java.time.temporal.ChronoUnit;

LocalDate start = LocalDate.of(2026, 1, 31);
System.out.println(start.plusMonths(1));
System.out.println(start.getDayOfWeek());
System.out.println(ChronoUnit.DAYS.between(start, LocalDate.of(2026, 3, 1)));
System.out.println(start.isBefore(LocalDate.of(2026, 2, 1)));
System.out.println(start.format(DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH)));
System.out.println(LocalDate.parse("2026-03-05").withDayOfMonth(1));
```

31 January plus one month is 28 February. Java thinks of that, you don't have to. Like strings, these objects never change, so catch the result.

### The server isn't in India
Your laptop runs on Indian time. The server in the cloud runs on UTC. This is how an app shows "yesterday" at 2 in the morning.

```run
import java.time.*;

Instant paid = Instant.parse("2026-03-04T20:30:00Z");
System.out.println("UTC:    " + paid.atZone(ZoneOffset.UTC).toLocalDateTime());
System.out.println("Indore: " + paid.atZone(ZoneId.of("Asia/Kolkata")).toLocalDateTime());
System.out.println("Same day? " + paid.atZone(ZoneOffset.UTC).toLocalDate().equals(paid.atZone(ZoneId.of("Asia/Kolkata")).toLocalDate()));
```

@art flow
{"items":[["Save","Always as an Instant, in UTC"],["Calculate days","First choose the zone, then ask for the date"],["Show","In the time of the person who is looking"]]}
One rule for the whole app: UTC inside, local time only at the door.
@end

::: mistake
Using `java.util.Date` and `SimpleDateFormat` in new code. They can be changed by anyone, count months from 0, and the formatter breaks with several threads. `java.time` has been there since 2014.
:::

## Money: never double
```run
System.out.println(0.1 + 0.2);
System.out.println(1.03 - 0.42);
System.out.println(0.1 + 0.2 == 0.3);
```

A `double` counts in halves, quarters, eighths. 0.1 can't be written exactly that way, just as 1/3 can't be written exactly as 0.333. For the height of a person that doesn't matter. For money it does.

```run
import java.math.*;

BigDecimal price = new BigDecimal("999.99");
BigDecimal gst = price.multiply(new BigDecimal("0.18")).setScale(2, RoundingMode.HALF_UP);
System.out.println("GST " + gst + ", total " + price.add(gst));

System.out.println(new BigDecimal(0.1));
System.out.println(new BigDecimal("2.0").equals(new BigDecimal("2.00")));
System.out.println(new BigDecimal("2.0").compareTo(new BigDecimal("2.00")) == 0);
```

Three rules for `BigDecimal`:

1. Make it from **text**, never from a `double`.
2. Compare with `compareTo`, because `equals` also looks at the number of zeros.
3. Always say how to round.

The other good way: count in **paise** with a `long`. ₹999.99 is 99999. That's what most payment companies do.

### Who gets the last paisa?
```run
long total = 10_000;
int people = 3;
long each = total / people, rest = total % people;
for (int i = 0; i < people; i++) System.out.print(each + (i < rest ? 1 : 0) + " ");
System.out.println();
```

100 rupees for three people. The parts must add up to the whole again, so the first one carries the extra paisa.

## Files: text in two lines
```run
import java.nio.file.*;

Path file = Files.createTempFile("students", ".csv");
Files.writeString(file, "Asha,82\nRavi,67\nNeha,91\n");
Files.writeString(file, "Om,55\n", StandardOpenOption.APPEND);

List<String> lines = Files.readAllLines(file);
System.out.println(lines.size() + " lines, the first is " + lines.get(0));
System.out.println(Files.exists(file) + " " + Files.size(file) + " bytes");
Files.delete(file);
```

`Path` is the address, and `Files` does the work. Both use UTF-8 by themselves.

### Large files
`readAllLines` puts everything into memory. With a log file of 5 GB your server dies. Read it like a stream, line by line:

```run
import java.nio.file.*;

Path file = Files.createTempFile("big", ".log");
Files.write(file, IntStream.range(0, 100_000).mapToObj(i -> i % 25_000 == 0 ? "ERROR at " + i : "ok " + i).toList());

try (Stream<String> lines = Files.lines(file)) {
    lines.filter(l -> l.startsWith("ERROR")).forEach(System.out::println);
}
Files.delete(file);
```

The `try` is needed here, because an open file must be closed again.

@art compare
{"left":{"title":"readAllLines","sub":"The whole bucket at once","points":["Simple","Fine up to a few MB","A 5 GB file needs more than 5 GB of memory"]},"right":{"title":"Files.lines","sub":"A tap you can open","points":["One line at a time","Any size","Must be closed"]}}
The same idea returns with database rows and with uploads.
@end

### Bytes and characters
The old classes all follow one pattern: `InputStream` and `OutputStream` move **bytes** (pictures, PDFs), `Reader` and `Writer` move **characters**. `Buffered…` around them fetches many at once instead of one by one.

::: class
Carrying water from the well. With a cup you walk a thousand times. With a bucket, ten times. The buffer is the bucket.
:::

## Uploads: trust nobody
In Spring an upload arrives as a `MultipartFile`. Its name comes from the visitor, and that can be a nasty one:

```run
import java.nio.file.*;

Path folder = Path.of("/app/uploads");
for (String name : List.of("photo.png", "../../etc/passwd")) {
    Path target = folder.resolve(name).normalize();
    System.out.println(name + " -> " + target + (target.startsWith(folder) ? " ok" : " NO! It wants to leave the folder"));
}
```

That's called **path traversal**. The safest way is to not use the name at all: save it under a random `UUID`, keep the real name in the database, and limit size and type.

::: mistake
Saving uploads on the server's own disk. In the cloud, that disk is empty again after every new release. Use file storage such as S3, and keep only the address in the database.
:::

## Settings don't belong in code
```run
import java.io.*;

Properties p = new Properties();
p.load(new StringReader("server.port=8080\ninstitute.name=The Prime Step\n"));
System.out.println(p.getProperty("institute.name") + " on port " + p.getProperty("server.port"));
System.out.println(p.getProperty("institute.city", "Indore"));
```

That's the very same format as Spring's `application.properties`. Passwords come from environment variables (`System.getenv("DB_PASSWORD")`), and never into git.

### A "stupid" question: why does the time in the database differ by five and a half hours?
Because the server thinks in UTC, and you're in India. Neither is wrong. Store the moment (`Instant`), and dress it in local time only when showing it.

## Check yourself
::: ask Which type for: a date of birth, the moment of a payment, a train at 10:15 in Bhopal?
`LocalDate`, `Instant`, `LocalTime` or `LocalDateTime`.
:::
::: ask Why not `double` for money?
It can't hold most decimals exactly, so small errors add up, and comparing goes wrong. Use `BigDecimal` from text, or whole paise.
:::
::: try Read lines such as `Asha,82` into records and print the average. Skip broken lines and count them.
`split(",")`, check the length, parse in a `try`, count in the `catch`. Real files are *always* broken somewhere.
:::

::: remember
UTC inside, local time at the door. Money in paise or BigDecimal. Big files line by line.
:::
