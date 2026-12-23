# Maven, Logging and Testing
> How a real project is laid out, what pom.xml says, logs instead of println, and tests with JUnit and Mockito.
---
You want to build a cupboard. The boards come from one shop, the screws from another, the hinges must match both. Before the first screw is in, you've spent half a day running around. **Maven** is the friend who does the running for you.

## From one file to a project
A real app has hundreds of files and uses other people's libraries. Somebody must fetch these, compile in the right order, run the tests and pack it all. That's a **build tool**: Maven or Gradle.

```text
fees-app/
  pom.xml                          what the project needs
  src/main/java/in/primestep/fees/ your code, in packages
  src/main/resources/              application.properties, SQL, pictures
  src/test/java/in/primestep/fees/ your tests, in the same packages
  target/                          what Maven makes. Never in git
```

The folders are always the same. So you can open any Java project in the world and find your way.

## pom.xml
```xml
<project>
  <modelVersion>4.0.0</modelVersion>
  <groupId>in.primestep</groupId>
  <artifactId>fees-app</artifactId>
  <version>1.0.0</version>

  <properties>
    <maven.compiler.release>21</maven.compiler.release>
  </properties>

  <dependencies>
    <dependency>
      <groupId>org.junit.jupiter</groupId>
      <artifactId>junit-jupiter</artifactId>
      <version>5.13.4</version>
      <scope>test</scope>
    </dependency>
  </dependencies>
</project>
```

Each library has an address of three parts: who, what, which version. Maven downloads it from **Maven Central** and keeps it in `.m2` on your computer.

| Scope | Is there |
|---|---|
| `compile` (normal) | always |
| `test` | only for tests |
| `runtime` | only while running, like a database driver |
| `provided` | the server brings it |

### The steps
@art flow
{"items":[["compile","javac for your code"],["test","runs all the tests. One red one stops everything"],["package","makes a .jar"],["verify","further checks"],["install","puts it into your own .m2"]]}
Each command also runs all the steps before it. `mvn package` compiles and tests too.
@end

```bash
mvn clean package        # throw away target, then build
mvn dependency:tree      # who brought this library?
java -jar target/fees-app-1.0.0.jar
```

Spring projects come with `mvnw`. It's a small script that fetches the right Maven by itself, so everyone on the team uses the same one: `./mvnw spring-boot:run`.

::: ask Why do Spring Boot dependencies have no version in pom.xml?
The parent `spring-boot-starter-parent` has a long list of versions that were tested together. You write only the name, and a **starter** such as `spring-boot-starter-web` brings a whole set of libraries.
:::

### Two libraries, two wishes
A needs Jackson 2.17, B needs 2.19. Only one can be there. Maven takes the one that is nearer to you in the tree. Then you may see `NoSuchMethodError`: the method was there when someone compiled, but not in the version you run. `mvn dependency:tree` shows you the culprit.

**Gradle** does the same job with a shorter file and is quicker in large projects. Learn one of them well, and you'll understand the other in a day.

## Logging
`System.out.println` is fine in these notes. On a server it isn't: no time, no importance, and you can't switch it off.

```java
private static final Logger log = LoggerFactory.getLogger(FeeService.class);

log.info("Payment {} of {} paise saved for student {}", paymentId, amount, studentId);
log.error("Payment {} failed", paymentId, e);
```

`{}` is a gap that is only filled when the line is really written. The exception goes last, without a gap, and then you get the whole stack trace.

| Level | For | In production |
|---|---|---|
| ERROR | somebody must look at it today | on |
| WARN | strange, but it goes on | on |
| INFO | the important steps | on |
| DEBUG | details while searching for a mistake | off |
| TRACE | everything | off |

Java has a small logger of its own, so you can see levels at work:

```run
import java.util.logging.*;

Logger log = Logger.getLogger("fees");
log.setUseParentHandlers(false);
Handler out = new StreamHandler(System.out, new SimpleFormatter() {
    @Override public String format(LogRecord r) { return r.getLevel() + " " + r.getMessage() + "\n"; }
});
log.addHandler(out);

log.info("Payment 17 saved");
log.fine("details that nobody wants to see today");
log.severe("Payment 18 failed");
out.flush();
```

In Spring you use SLF4J (the interface) with Logback (the one who writes). Both come with every starter.

::: mistake
Writing passwords, tokens, card numbers or whole requests into the log. Logs are copied, sent around and kept for years. Write the id, not the person.
:::

## Testing
You change the discount on Friday evening. Does the late fee still work? You could click through the app for an hour. Or you run 200 small tests in four seconds.

@art funnel
{"items":[["Many unit tests","one class, no database, milliseconds"],["Some integration tests","with a database and Spring, seconds"],["Few end-to-end tests","the whole app in a browser, minutes"]]}
Wide at the top, because the small ones are cheap and tell you exactly where it hurts.
@end

### JUnit
```java
class FeeCalculatorTest {
    private final FeeCalculator calc = new FeeCalculator();

    @Test
    void addsTheLateFeeAfterTheTenth() {
        int fee = calc.fee(4000, LocalDate.of(2026, 3, 11));
        assertEquals(4200, fee);
    }

    @ParameterizedTest
    @CsvSource({ "1, 4000", "10, 4000", "11, 4200", "31, 4200" })
    void dependsOnTheDay(int day, int expected) {
        assertEquals(expected, calc.fee(4000, LocalDate.of(2026, 3, day)));
    }

    @Test
    void refusesANegativeFee() {
        assertThrows(IllegalArgumentException.class, () -> calc.fee(-1, LocalDate.now()));
    }
}
```

Every test has the same three parts: **prepare, do, check**. And the interesting values are at the *edges*: the 10th and the 11th.

How does JUnit find the tests? You can answer that now: annotations and reflection. Here's a tiny JUnit:

```run
import java.lang.annotation.*;

@Retention(RetentionPolicy.RUNTIME) @interface Test {}

class FeeCalculator {
    int fee(int fee, int day) { if (fee < 0) throw new IllegalArgumentException(); return day > 10 ? fee + 200 : fee; }
}
class FeeTests {
    @Test void noLateFeeOnTheTenth() { same(4000, new FeeCalculator().fee(4000, 10)); }
    @Test void lateFeeOnTheEleventh() { same(4200, new FeeCalculator().fee(4000, 11)); }
    @Test void thisOneIsWrongOnPurpose() { same(9999, new FeeCalculator().fee(4000, 11)); }
    static void same(Object a, Object b) { if (!a.equals(b)) throw new AssertionError("expected " + a + " but was " + b); }
}

var tests = Stream.of(FeeTests.class.getDeclaredMethods()).filter(m -> m.isAnnotationPresent(Test.class)).sorted(Comparator.comparing(m -> m.getName())).toList();
for (var m : tests) {
    try { m.setAccessible(true); m.invoke(new FeeTests()); System.out.println("ok    " + m.getName()); }
    catch (java.lang.reflect.InvocationTargetException e) { System.out.println("FAIL  " + m.getName() + ": " + e.getCause().getMessage()); }
}
```

### Mockito: stand-ins
`FeeService` needs a repository and a sender. In a test you want neither a database nor real messages. So you take stand-ins:

```java
@ExtendWith(MockitoExtension.class)
class FeeServiceTest {
    @Mock StudentRepository students;
    @Mock Sender sender;
    @InjectMocks FeeService service;

    @Test
    void remindsOnlyThoseWhoOwe() {
        when(students.owing()).thenReturn(List.of("Asha"));

        service.remindAll();

        verify(sender).send("Asha, your fee is due.");
        verifyNoMoreInteractions(sender);
    }
}
```

@art talk
{"who":["Test","FeeService","Fake repo","Fake sender"],"says":[[0,2,"if asked, say: Asha"],[0,1,"remindAll()"],[1,2,"owing()"],[2,1,"Asha"],[1,3,"send(...)"],[0,3,"were you called?"]]}
`when` teaches the stand-in its line. `verify` asks afterwards what it was told.
@end

This works so easily because the tools come through the constructor. Code that writes `new SmsSender()` inside can't be tested like this.

::: class
In driving school the first emergency stop isn't practised with a real child on the road. There's a cardboard one. You test *your* brakes, not the child.
:::

### What to test
- The rules: fees, rights, discounts, dates.
- The edges: 0, one, full, empty, null, the last day.
- Each bug you've found. First a test that shows it, then the fix. It'll never come back.

Not worth it: getters, and whether Spring itself works.

::: mistake
A test that uses today's date. It's green until the 11th of the month, and then red for everyone. Hand the date in, as above, or use a `Clock` that you can stop.
:::

## In Spring Boot later
| Annotation | Starts |
|---|---|
| none | nothing. Plain JUnit and Mockito, the quickest |
| `@WebMvcTest` | only the web part, for controllers |
| `@DataJpaTest` | only the database part |
| `@SpringBootTest` | everything. Slow, so only a few |

### A "stupid" question: why not print with System.out.println?
On your laptop, nobody minds. On a server at 3 at night you want to know *when*, *where* and *how bad*, and you want to switch the chatter off without touching the code. That's logging.

## Check yourself
::: ask What does `mvn package` do?
It compiles the code, compiles and runs the tests, and packs it all into a jar in `target`.
:::
::: ask What is the difference between a mock and the real thing?
A mock has the same methods but no behaviour. You tell it what to answer, and later you can ask which calls it got.
:::
::: try Write a test for the `slug` method from chapter 3. Which five inputs would you take?
A normal title, one with signs like `&`, one with spaces at the ends, an empty one, and one in Hindi. The last one gives an empty slug. Is that what you want? That's how tests find bugs.
:::

::: remember
Same folders everywhere. Log ids, not secrets. Prepare, do, check, and test the edges.
:::
