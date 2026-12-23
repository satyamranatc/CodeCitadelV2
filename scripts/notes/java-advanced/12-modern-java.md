# Modern Java: Optional, Enums and Patterns
> Saying "perhaps nothing" honestly with Optional, enums that can do things, sealed types, switch with patterns, and small things that make code shorter.
---
## Optional: perhaps there is something
`findStudent(9)` finds nobody. What should it return? `null` is a trap: nothing in the method's head warns you, and the program crashes somewhere else, an hour later.

`Optional<Student>` says it openly: *there may be nothing in here.*

@art compare
{"left":{"title":"returns Student","sub":"and sometimes null","points":["You must know it by heart","The crash comes later, somewhere else"]},"right":{"title":"returns Optional<Student>","sub":"a box that may be empty","points":["You can't overlook it","You must decide what happens when it's empty"]}}
The type itself is the warning sign.
@end

```run
record Student(String name, String email) {}
Map<Integer, Student> db = Map.of(1, new Student("Asha", "asha@x.in"), 2, new Student("Ravi", null));
IntFunction<Optional<Student>> find = id -> Optional.ofNullable(db.get(id));

System.out.println(find.apply(1).map(Student::name).orElse("nobody"));
System.out.println(find.apply(9).map(Student::name).orElse("nobody"));
System.out.println(find.apply(2).map(Student::email).orElse("no email"));
find.apply(1).ifPresentOrElse(s -> System.out.println("Hello " + s.name()), () -> System.out.println("Who?"));
```

Student 2 exists but has no email. `map` noticed the `null` and made an empty box out of it.

| You want | Write |
|---|---|
| A replacement | `orElse("nobody")` |
| A replacement that costs something | `orElseGet(() -> load())` |
| An error | `orElseThrow(() -> new StudentNotFound(id))` |
| Do something if it's there | `ifPresent(s -> ...)` |

::: mistake
`find(id).get()` without a check. If it's empty, it crashes, so you've only made `null` longer. And don't use Optional for fields or parameters. It's made for **return values**.
:::

## Enums: a fixed list with brains
A payment is NEW, PAID or REFUNDED. With plain text, sooner or later someone writes "Payed". An **enum** allows only what's on the list:

```run
enum Plan {
    MONTHLY(1, 0), HALF_YEAR(6, 10), YEARLY(12, 20);

    private final int months, discount;
    Plan(int months, int discount) { this.months = months; this.discount = discount; }
    int price(int perMonth) { return perMonth * months * (100 - discount) / 100; }
}

for (Plan p : Plan.values()) System.out.println(p + " costs ₹" + p.price(1500));
System.out.println(Plan.valueOf("YEARLY").price(1000));
System.out.println(Plan.MONTHLY == Plan.valueOf("MONTHLY"));
```

Each constant is one single object, so `==` is right for enums. They can have fields, methods and even a different behaviour each.

### Which step may follow?
```run
enum Order {
    NEW, PAID, SHIPPED, DONE;
    private static final Map<Order, Set<Order>> NEXT = Map.of(NEW, Set.of(PAID), PAID, Set.of(SHIPPED), SHIPPED, Set.of(DONE), DONE, Set.of());
    boolean canBecome(Order o) { return NEXT.get(this).contains(o); }
}

System.out.println(Order.NEW.canBecome(Order.PAID));
System.out.println(Order.NEW.canBecome(Order.DONE));
```

@art chain
{"nodes":["NEW","PAID","SHIPPED","DONE"]}
The rules stand in one place. Nobody can send out an order that wasn't paid.
@end

::: mistake
Saving an enum in the database by its number. JPA does that if you say nothing: NEW is 0, PAID is 1. Then someone adds a constant in the middle, and all old rows mean something else. Write `@Enumerated(EnumType.STRING)`.
:::

## switch, grown up
The old `switch` needed `break`, and forgetting one was a famous bug. The new one is an **expression**: it gives back a value.

```run
enum Day { MON, TUE, SAT, SUN }
static String batch(Day d) {
    return switch (d) {
        case SAT, SUN -> "weekend batch";
        case MON -> { String t = "5 pm"; yield "evening batch at " + t; }
        case TUE -> "morning batch";
    };
}

System.out.println(batch(Day.SUN));
System.out.println(batch(Day.MON));
```

All days are covered, so no `default` is needed. Add WED to the enum, and the compiler shows you each place you must look at. That's worth more than any comment.

## Sealed types and patterns
A payment comes by UPI, card or cash, and *nothing else*. `sealed` says who is allowed to belong:

```run
sealed interface Payment permits Upi, Card, Cash {}
record Upi(String id) implements Payment {}
record Card(String last4, int months) implements Payment {}
record Cash() implements Payment {}

static String receipt(Payment p) {
    return switch (p) {
        case Upi(String id) -> "UPI from " + id;
        case Card(String last4, int months) when months > 1 -> "Card " + last4 + " in " + months + " parts";
        case Card c -> "Card " + c.last4();
        case Cash c -> "Cash";
    };
}

for (Payment p : List.of(new Upi("asha@upi"), new Card("4242", 6), new Card("1111", 1), new Cash())) System.out.println(receipt(p));
```

@art graph
{"nodes":["Payment (sealed)","Upi","Card","Cash"],"links":[[0,1,""],[0,2,""],[0,3,""]]}
A closed family. The compiler knows every member and checks that you forgot nobody.
@end

A lot happens in that `switch`: it checks the type, opens the record and takes the fields out, and `when` adds a condition. That's **pattern matching**, ready since Java 21.

::: class
A post office with a sorting machine. It looks at the parcel, sees its shape, opens the right flap and reads the label. All in one movement.
:::

## The small helpers
```run
var names = new ArrayList<String>();
names.add("Asha");
names.addFirst("Ravi");
System.out.println(names.getFirst() + " " + names.getLast() + " " + names.reversed());

Object x = "Indore";
if (x instanceof String s && s.length() > 3) System.out.println(s.toUpperCase());

for (var _ : List.of(1, 2)) System.out.print("hi ");
System.out.println();
```

- **`var`**: the compiler works out the type. Good when the right side already says it, bad in `var x = load();`.
- **`getFirst`, `getLast`, `reversed`** came with Java 21.
- **`_`** for a name you don't need came with Java 22.

## What came when
| Version | What people ask about |
|---|---|
| 8 | lambdas, streams, Optional, `java.time`, default methods |
| 9 to 11 | `List.of`, modules, `var`, the new HTTP client |
| 14 to 17 | `switch` expressions, text blocks, records, sealed, `instanceof` patterns |
| 21 | virtual threads, patterns in `switch`, sequenced collections |
| 25 | the newest LTS, with a shorter way to write `main` |

### A "stupid" question: isn't Optional just null in a nice box?
Exactly, and the box is the point. With `null` you forget to look. With the box you have to open it before you get anything, so you can't forget.

## Check yourself
::: ask Why `orElseGet` and not `orElse` for something expensive?
The value for `orElse` is always worked out, even when nobody needs it. `orElseGet` takes a Supplier and runs it only when the box is empty.
:::
::: ask Why can you compare enums with `==`?
Each constant exists exactly once in the program. And `==` doesn't crash on null.
:::
::: ask What do you gain from `sealed`?
The compiler knows all the kinds. A `switch` without `default` must cover them all, and when a new kind arrives, it shows you every place to change.
:::
::: try Model the result of a login: Success with a name, WrongPassword with the tries left, Locked. Turn each into a message.
A `sealed interface LoginResult` with three records, and a `switch` with `case WrongPassword(int left) -> left + " tries left"`. No `null`, no magic numbers.
:::

::: remember
Optional for returns, enum for fixed lists, records for data, sealed for closed families. Let the compiler remember things for you.
:::
