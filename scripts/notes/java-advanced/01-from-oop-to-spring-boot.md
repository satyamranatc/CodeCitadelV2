# From OOP to Spring Boot
> What you need between your first classes and your first web backend, which Java version to use, and the one OOP idea that all of Spring is built on.
---
## Where you stand
You can write a class. You know constructors, inheritance and interfaces. Then you open a Spring Boot tutorial, and the first screen says this:

```java
@RestController
public class StudentController {
    private final StudentService service;

    public StudentController(StudentService service) { this.service = service; }

    @GetMapping("/students")
    public List<String> names() {
        return service.all().stream().map(Student::name).sorted().toList();
    }
}
```

What is `@RestController`? Who calls that constructor? What are `<String>`, `::` and `stream()`? None of this is Spring magic. It's all plain Java that comes *after* OOP. This course is that missing part.

@art stairs
{"items":[["OOP","Classes, objects, interfaces. You are here"],["Tools","Strings, collections, generics, streams"],["Engine","Threads, memory, reflection"],["Web","Databases, HTTP, JSON, testing"]],"up":"you can do this","over":"Spring Boot"}
Skip the middle steps, and Spring feels like spells you copy. Climb them, and you can read it.
@end

## What each part is for
| You will learn | Because Spring Boot |
|---|---|
| Strings | gets and sends text all day long |
| Collections | gives you lists of rows and maps of settings |
| Generics | is full of types like `ResponseEntity<List<Student>>` |
| Exceptions | turns them into error pages like 404 and 400 |
| Lambdas and streams | uses them for queries, security rules and more |
| Threads | handles every visitor on their own thread |
| Annotations and reflection | is built out of them |
| JDBC and transactions | hides them under Spring Data |
| HTTP and JSON | speaks them with every browser and app |

## Which Java?
A new version comes out every six months. Most companies only use the ones that are supported for years, called **LTS** (long-term support).

@art years
{"items":[["8","Lambdas and streams","2014. Still running in many old companies"],["11","A new HTTP client","2018"],["17","Records, text blocks, sealed classes","2021. The least that today's Spring Boot accepts"],["21","Virtual threads, pattern matching","2023. A very common choice now"],["25","The newest LTS","2025. What the Run buttons on these pages use"]]}
Learn with 21 or 25. In interviews, know what came with 8 and with 17.
@end

::: ask A friend says: "JDK, JRE, JVM, it's all the same." Is it?
No. The **JVM** is the engine that runs bytecode. The **JRE** was the engine plus the standard library. The **JDK** is the full kit for developers, with the compiler `javac` inside. You install the JDK.
:::

## How to use these pages
Most examples show only the lines that matter. They run inside `main`, and the page adds the rest for you. The copy button gives you a complete `Main.java` that you can paste into your editor.

```run
String course = "Java Advanced";
int chapters = 24;
System.out.println(course + " has " + chapters + " chapters.");
```

Press **Run it yourself** under an example, change something, and look at what happens. Breaking it is allowed. It's the quickest way to learn.

## The one OOP idea to repeat
If you take only one thing from OOP into Spring, take this: **talk to an interface, not to a class**.

Here is a service that makes its own tool:

```java
class FeeService {
    private final SmsSender sender = new SmsSender();   // stuck with SMS for ever
    void remind(String student) { sender.send(student + ", your fee is due."); }
}
```

It works. Then the institute wants WhatsApp, and you must open `FeeService` and change it. And when you test it, real messages go out to real students.

Now the same thing with an interface, given from outside:

```run
interface Sender { void send(String text); }

class Sms implements Sender { public void send(String t) { System.out.println("SMS: " + t); } }
class WhatsApp implements Sender { public void send(String t) { System.out.println("WhatsApp: " + t); } }

class FeeService {
    private final Sender sender;
    FeeService(Sender sender) { this.sender = sender; }
    void remind(String student) { sender.send(student + ", your fee is due."); }
}

new FeeService(new Sms()).remind("Asha");
new FeeService(new WhatsApp()).remind("Ravi");
```

`FeeService` didn't change by one letter. It doesn't know who sends, and it doesn't care.

@art graph
{"nodes":["FeeService","Sender (interface)","Sms","WhatsApp","A fake one for tests"],"links":[[0,1,"knows only this"],[1,2,""],[1,3,""],[1,4,""]]}
The interface is a socket in the wall. Anything with the right plug fits.
@end

::: class
Your phone charger doesn't know which power station makes the electricity. It only knows the socket. So the city can change the whole power station at night, and in the morning your phone is full.
:::

Handing an object its tools from outside is called **dependency injection**. In the examples above, *we* wrote `new Sms()` and handed it over. In Spring, a container does that for you. That is the heart of Spring, and in chapter 19 you will build a tiny one yourself.

::: mistake
Making an interface for every single class "because that's clean". If there will only ever be one kind, and you don't need a fake one in tests, a plain class is fine. Add the interface on the day a second one appears.
:::

## Quick check of your OOP
::: ask What is the difference between an abstract class and an interface?
An abstract class can hold fields and shared code, and a class can extend only one. An interface is a promise of what something can do, and a class can implement many. Since Java 8, interfaces may have `default` methods with code too, but still no fields that change.
:::
::: ask Overloading or overriding: which one is decided while the program runs?
Overriding. Java looks at the real object and takes its method. Overloading, the same name with other parameters, is decided by the compiler.
:::
::: ask What does `final` mean on a variable, a method and a class?
A variable can't be given another value. A method can't be overridden. A class can't be extended. `String` is a final class.
:::
::: try Add an `Email` sender to the example above and use it, without touching `FeeService`.
Write `class Email implements Sender { public void send(String t) { System.out.println("Email: " + t); } }` and then `new FeeService(new Email()).remind("Meera");`. If you had to change `FeeService`, look again.
:::

### A "stupid" question: can't I skip this and start with Spring Boot straight away?
You can, and many do. It works until the first error. Then you read forty lines and understand none of them. These chapters are for that moment. *Neev pehle, building baad mein.*

::: remember
Depend on an interface, and get it from outside. Everything else in Spring grows out of this.
:::
