# Design Patterns You Will Meet in Spring
> Eight patterns that Spring uses all day, each with a small example, and how an app is divided into layers.
---
## A name for a good idea
Programmers solve the same problems again and again. A **design pattern** is a solution that worked so often that it got a name. You say "use a builder", and everyone knows what you mean.

You've already built three of them in this course, without the names: strategy (chapter 10), proxy (chapter 19) and dependency injection.

@art family
{"items":[["Singleton","Only one","One object for everybody","every Spring bean"],["Factory","Who makes it","One place that makes objects","@Bean methods"],["Builder","Many optional parts","Step by step to one object","ResponseEntity.ok()"],["Strategy","Ways to do it","Choose the behaviour","PasswordEncoder"],["Proxy","A wrapper","Something before and after","@Transactional"],["Template","The steps are fixed","You fill one gap","JdbcTemplate"],["Observer","Tell those who care","One event, many listeners","@EventListener"],["Adapter","Doesn't fit","A plug between two shapes","DTO mappers"]]}
The last line of each card shows where it lives in Spring.
@end

## Singleton: only one
The plain Java way, the safest form is an enum:

```run
enum Settings {
    INSTANCE;
    private final Map<String, String> values = Map.of("institute", "The Prime Step");
    String get(String key) { return values.get(key); }
}

System.out.println(Settings.INSTANCE.get("institute"));
System.out.println(Settings.INSTANCE == Settings.valueOf("INSTANCE"));
```

In interviews they ask for the version with `getInstance()` that is made only when needed. The neatest one uses a small inner class, because Java loads a class only once, and only when somebody needs it:

```run
class Database {
    private Database() { System.out.println("connecting..."); }
    private static class Holder { static final Database ONE = new Database(); }
    static Database getInstance() { return Holder.ONE; }
}

System.out.println("before");
Database a = Database.getInstance(), b = Database.getInstance();
System.out.println(a == b);
```

::: mistake
Writing singletons yourself in a Spring app. `Database.getInstance()` in the middle of your code is a hidden tool that nobody sees in the constructor and no test can replace. Let Spring keep the single object, and take it through the constructor.
:::

## Factory: one place that decides
```run
interface Sender { String send(String text); }

static Sender senderFor(String channel) {
    return switch (channel) {
        case "sms" -> t -> "SMS: " + t;
        case "whatsapp" -> t -> "WhatsApp: " + t;
        default -> throw new IllegalArgumentException("No channel called " + channel);
    };
}

System.out.println(senderFor("sms").send("Class at 5"));
System.out.println(senderFor("whatsapp").send("Class at 5"));
```

In Spring, a `@Bean` method is a factory: you decide there how an object is made.

```java
@Configuration
class MailConfig {
    @Bean
    Sender sender(@Value("${mail.key}") String key) { return new WhatsApp(key); }
}
```

You need this for classes that aren't yours, because you can't write `@Component` over someone else's code.

## Builder: many parts, most of them optional
`new Course("Java", 12000, null, true, null, 3)`. What was the `true` again? A builder gives each part its name:

```run
class Course {
    private final String name; private final int fee; private final boolean online; private final String teacher;
    private Course(Builder b) { name = b.name; fee = b.fee; online = b.online; teacher = b.teacher; }
    static Builder named(String name) { return new Builder(name); }
    @Override public String toString() { return name + ", ₹" + fee + (online ? ", online" : "") + (teacher == null ? "" : ", with " + teacher); }

    static class Builder {
        private final String name; private int fee; private boolean online; private String teacher;
        Builder(String name) { this.name = name; }
        Builder fee(int f) { fee = f; return this; }
        Builder online() { online = true; return this; }
        Builder teacher(String t) { teacher = t; return this; }
        Course build() { if (fee <= 0) throw new IllegalStateException("A course needs a fee"); return new Course(this); }
    }
}

System.out.println(Course.named("Java").fee(12000).online().build());
System.out.println(Course.named("SQL").fee(8000).teacher("Neha").build());
```

Each method returns `this`, and that's why they can be chained. The library Lombok writes all that for you with `@Builder`. For two or three fields, take a record instead.

## Strategy: change the behaviour
You know it: an interface, several ways, one is chosen. In Spring there's a very handy form. Ask for a *map* of all the beans of a kind:

```java
@Service
class PaymentService {
    private final Map<String, PaymentMethod> methods;        // "upi" -> Upi, "card" -> Card
    PaymentService(Map<String, PaymentMethod> methods) { this.methods = methods; }
    void pay(String how, int amount) { methods.get(how).pay(amount); }
}
```

Here's the same without Spring:

```run
interface Discount { int apply(int fee); }

Map<String, Discount> discounts = new TreeMap<>(Map.of(
    "none", fee -> fee,
    "early", fee -> fee * 90 / 100,
    "sibling", fee -> fee - 1000));

for (var d : discounts.entrySet()) System.out.println(d.getKey() + ": ₹" + d.getValue().apply(12000));
```

A new kind of discount doesn't touch the old ones. That's the **open-closed principle**: open for new things, closed for changes.

## Template: the steps are fixed
Asking a database is always the same: take a connection, ask, read the rows, close everything, even after an error. Only *what* you ask and how you read a row is different. So write the frame once:

```run
static <T> List<T> query(String sql, Function<String[], T> row) {
    System.out.println("open connection");
    try {
        System.out.println("run: " + sql);
        List<String[]> rows = List.of(new String[] { "1", "Asha" }, new String[] { "2", "Ravi" });
        return rows.stream().map(row).toList();
    } finally { System.out.println("close connection"); }
}

record Student(int id, String name) {}
System.out.println(query("SELECT id, name FROM students", r -> new Student(Integer.parseInt(r[0]), r[1])));
```

That's `JdbcTemplate`. You only bring the gap: a lambda for one row.

::: class
A printed form at the bank. The order, the stamps and the signatures are fixed. You only fill in your name and the amount.
:::

## Observer: tell those who care
A student joins. Send an email, open a fee account, tell the teacher. If all of this stands in `join()`, the method grows every month. Better: announce it, and whoever cares listens.

```run
record StudentJoined(String name) {}

class Events {
    private final List<Consumer<StudentJoined>> listeners = new ArrayList<>();
    void listen(Consumer<StudentJoined> l) { listeners.add(l); }
    void publish(StudentJoined e) { listeners.forEach(l -> l.accept(e)); }
}

Events events = new Events();
events.listen(e -> System.out.println("Email: Welcome, " + e.name()));
events.listen(e -> System.out.println("Fees: new account for " + e.name()));
events.publish(new StudentJoined("Asha"));
```

@art graph
{"nodes":["StudentService","StudentJoined","Mail","Fees","Teacher's list"],"links":[[0,1,"publishes"],[1,2,""],[1,3,""],[1,4,""]]}
The service doesn't know who is listening. A new listener is a new class, and nothing else changes.
@end

In Spring: `publisher.publishEvent(new StudentJoined(name))` and `@EventListener`. It's still all in one program. Between several programs, Kafka or RabbitMQ do the same.

## Layers: everyone has one job
Nearly every Spring app is built like this:

@art graph
{"nodes":["Controller: speaks HTTP","Service: knows the rules","Repository: speaks SQL","Database"],"links":[[0,1,"DTOs"],[1,2,"entities"],[2,3,""]]}
Calls go only downwards. The repository never calls the service.
@end

| Layer | May | Must not |
|---|---|---|
| Controller | read the request, check it, choose the status | decide about fees |
| Service | decide, calculate, start transactions | know about HTTP |
| Repository | save and find | know why |

A quick test for your own code: could you use the service from a command line, without any web? If yes, the layers are right.

::: mistake
Patterns for the sake of patterns. An `AbstractSenderFactoryProvider` for two lines of code helps nobody. First write it simply. When the *same* pain comes back for the third time, take the pattern that cures it.
:::

## SOLID, in one line each
- **S**ingle responsibility: one class, one reason to change it.
- **O**pen-closed: add new things without changing old ones.
- **L**iskov: a subclass must work wherever its parent does.
- **I**nterface segregation: several small interfaces instead of one giant.
- **D**ependency inversion: depend on interfaces, not on details. Chapter 1!

### A "stupid" question: do I have to know all 23 by heart?
No. Seven are enough for daily life, and you'll recognise the others when you meet them. Patterns are for *talking*. "It's a strategy" saves five minutes of explaining.

## Check yourself
::: ask How is a Spring singleton different from the pattern?
The pattern allows only one object in the whole program, forced by the class itself. Spring keeps one per container, and your class stays perfectly normal.
:::
::: ask Where do you see the builder in Spring?
`ResponseEntity.status(201).header(...).body(...)`, the settings of Spring Security, `UriComponentsBuilder`.
:::
::: ask Which pattern is behind `@Cacheable`?
Proxy. The wrapper first looks into the cache and calls your method only if it finds nothing.
:::
::: try Your app should export reports as CSV, PDF and later Excel. Which pattern, and what does it look like?
Strategy: `interface Exporter { byte[] export(Report r); }`, one class for each kind, and a map from the name to the exporter. Excel is then one new class.
:::

::: remember
Name the problem first, then the pattern. Controller speaks HTTP, service knows the rules, repository speaks SQL.
:::
