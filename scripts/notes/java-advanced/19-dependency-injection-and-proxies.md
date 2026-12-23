# Build Your Own Little Spring
> Inversion of control, a working container in thirty lines, what a bean is, and how a proxy adds transactions and logging around your methods.
---
## Who makes the objects?
An app of normal size has a hundred classes that need each other. The controller needs the service, the service needs two repositories and the mail sender, and these need the database settings. If you write all this yourself, your `main` looks like this:

```java
DataSource db = new DataSource(url, user, password);
StudentRepository students = new StudentRepository(db);
FeeRepository fees = new FeeRepository(db);
Sender sender = new WhatsApp(apiKey);
FeeService feeService = new FeeService(fees, students, sender);
FeeController controller = new FeeController(feeService);
// ... and 94 more lines, in exactly the right order
```

**Inversion of control** turns this around. You no longer fetch your tools. You say in the constructor what you need, and somebody brings it.

::: class
At home you cook: go to the market, buy, wash, cut. In a wedding kitchen, the cook stands at the stove and says "onions, cut", and they're there. He doesn't care who cut them. He only cooks.
:::

The somebody is called a **container**. The objects it makes and looks after are called **beans**.

## A container in thirty lines
We have all the pieces: annotations, reflection, generics, maps. So let's build one.

```run
import java.lang.annotation.*;

@Retention(RetentionPolicy.RUNTIME) @interface Component {}

class Container {
    private final List<Class<?>> known;
    private final Map<Class<?>, Object> beans = new LinkedHashMap<>();

    Container(Class<?>... classes) {
        known = Stream.of(classes).filter(c -> c.isAnnotationPresent(Component.class)).toList();
        for (Class<?> c : known) get(c);
    }

    <T> T get(Class<T> wanted) {
        for (Object b : beans.values()) if (wanted.isInstance(b)) return wanted.cast(b);
        List<Class<?>> fit = known.stream().filter(wanted::isAssignableFrom).toList();
        if (fit.isEmpty()) throw new IllegalStateException("No bean of type " + wanted.getSimpleName());
        if (fit.size() > 1) throw new IllegalStateException("Which one? " + fit.stream().map(Class::getSimpleName).toList());
        return wanted.cast(make(fit.get(0)));
    }

    private Object make(Class<?> c) {
        try {
            var constructor = c.getDeclaredConstructors()[0];
            constructor.setAccessible(true);
            Object[] needs = Stream.of(constructor.getParameterTypes()).map(this::get).toArray();
            Object bean = constructor.newInstance(needs);
            System.out.println("made " + c.getSimpleName() + " with " + needs.length + " tools");
            beans.put(c, bean);
            return bean;
        } catch (ReflectiveOperationException e) { throw new IllegalStateException(e); }
    }
}

interface Sender { void send(String text); }
@Component class WhatsApp implements Sender { public void send(String t) { System.out.println("WhatsApp: " + t); } }
@Component class StudentRepository { List<String> all() { return List.of("Asha", "Ravi"); } }
@Component class FeeService {
    private final StudentRepository students; private final Sender sender;
    FeeService(StudentRepository students, Sender sender) { this.students = students; this.sender = sender; }
    void remindAll() { for (String s : students.all()) sender.send(s + ", your fee is due."); }
}

Container spring = new Container(FeeService.class, WhatsApp.class, StudentRepository.class);
spring.get(FeeService.class).remindAll();
System.out.println(spring.get(FeeService.class) == spring.get(FeeService.class));
```

Read the output carefully. We asked for `FeeService` first. The container saw that it needs two things, and made those first. Nobody told it the order.

@art graph
{"nodes":["get(FeeService)","Look at its constructor","get(Repository)","get(Sender)","Call the constructor with both","Keep it, hand it out"],"links":[[0,1,"reflection"],[1,2,""],[1,3,""],[2,4,""],[3,4,""],[4,5,""]]}
The method calls itself for every tool. That's the whole secret of a container.
@end

The real one does the same, plus a lot of comfort: it finds classes in your packages by itself, reads settings, and cleans up at the end.

## The same in Spring
| Here | In Spring |
|---|---|
| `@Component` | `@Component`, `@Service`, `@Repository`, `@Controller` |
| `new Container(...)` | `SpringApplication.run(App.class)` |
| `known` | component scan |
| `beans` | the `ApplicationContext` |
| "No bean of type" | `NoSuchBeanDefinitionException` |
| "Which one?" | `NoUniqueBeanDefinitionException` |

For the last one, Spring has `@Primary` ("take this one if in doubt") and `@Qualifier("sms")` ("I want exactly that one").

### Constructor, please
```java
@Service
class FeeService {
    private final StudentRepository students;               // good
    FeeService(StudentRepository students) { this.students = students; }
}

@Service
class OldFeeService {
    @Autowired private StudentRepository students;          // works, but avoid it
}
```

With the constructor, the field can be `final`, a missing tool is noticed at the start, and in a test you simply write `new FeeService(fake)`. If there's only one constructor, you don't even need `@Autowired`.

::: ask Your constructor has nine parameters. What does it tell you?
That the class does too much. The long constructor isn't the problem, it only makes the problem visible. Split the class.
:::

### One for all
By default there's **one** object of each bean, called a *singleton*. `==` was `true` above. So it's used by all threads at once, and that's why a service must not remember anything about a visitor (chapter 15).

### When two need each other
A needs B, and B needs A. Our container would run in circles until the stack is full. Spring notices it and stops with "The dependencies of some of the beans form a cycle". Don't switch the check off. Move what both need into a third class.

## Proxies: a wrapper around your object
Now the second big trick. `@Transactional`, `@Async`, `@Cacheable`: how can a note on a method start a transaction *before* it and finish it *after*?

Spring doesn't give you your object. It gives you a **proxy**: something that looks the same and has your object inside.

@art talk
{"who":["Controller","Proxy","FeeService"],"says":[[0,1,"pay(asha)"],[1,1,"BEGIN"],[1,2,"pay(asha)"],[2,1,"done"],[1,1,"COMMIT"],[1,0,"done"]]}
The controller doesn't notice. It believes it's talking to the service.
@end

Java can make such a wrapper for any interface, while running:

```run
import java.lang.annotation.*;
import java.lang.reflect.*;

@Retention(RetentionPolicy.RUNTIME) @interface Transactional {}

interface FeeService { void pay(String who, int amount); String hello(); }
class RealFeeService implements FeeService {
    @Transactional public void pay(String who, int amount) {
        System.out.println("  saving " + amount + " for " + who);
        if (amount < 0) throw new IllegalArgumentException("below zero");
    }
    public String hello() { return "hi"; }
}

static FeeService withTransactions(FeeService real) {
    return (FeeService) Proxy.newProxyInstance(Main.class.getClassLoader(), new Class<?>[] { FeeService.class }, (proxy, method, args) -> {
        Method m = real.getClass().getMethod(method.getName(), method.getParameterTypes());
        m.setAccessible(true);
        if (!m.isAnnotationPresent(Transactional.class)) return m.invoke(real, args);
        System.out.println("BEGIN");
        try {
            Object result = m.invoke(real, args);
            System.out.println("COMMIT");
            return result;
        } catch (InvocationTargetException e) {
            System.out.println("ROLLBACK");
            throw e.getCause();
        }
    });
}

FeeService service = withTransactions(new RealFeeService());
service.pay("Asha", 4000);
System.out.println(service.hello());
try { service.pay("Ravi", -1); } catch (IllegalArgumentException e) { System.out.println("error: " + e.getMessage()); }
```

That's `@Transactional`. Not one line about transactions stands in the service itself.

For classes without an interface, Spring makes a subclass while the program runs (with a tool called CGLIB). So such a class or method must not be `final` or `private`. Otherwise there's nothing to override, and the annotation is quietly ignored.

### AOP, in one sentence
**Aspect-oriented programming** means: write a thing that's needed everywhere (logging, timing, rights, transactions) once, and wrap it around many methods.

## The famous trap
```java
@Service
class ReportService {
    void all() { for (int id : ids) one(id); }      // calls this.one(), not the proxy!

    @Transactional
    void one(int id) { ... }
}
```

@art compare
{"left":{"title":"Call from outside","sub":"controller → proxy → service","points":["Goes through the wrapper","The transaction starts"]},"right":{"title":"Call from inside","sub":"this.one()","points":["Already inside the wrapper","Nobody starts anything, and there is no error"]}}
The same is true for `@Async` and `@Cacheable`.
@end

::: mistake
Calling an annotated method from its own class. The proxy stands at the front door, and you're already in the house. Move the method into another bean.
:::

### A "stupid" question: why shouldn't I just write new? It's one word!
For a list, do. But if your service makes its own database, you can't give it a pretend one for testing. Whoever gets things handed to them can be handed something else.

## Check yourself
::: ask What is inversion of control?
Your code doesn't make and fetch its tools any more. A container makes the objects and hands them in. Dependency injection is how it does that.
:::
::: ask What is a bean?
An object that the Spring container makes and looks after. By default there is one of each kind.
:::
::: ask Why does `@Transactional` do nothing on a private method?
The proxy can't override it, so the call never passes through it.
:::
::: try Add a `@Timed` annotation to the proxy example that prints how long a method took.
In the handler: take `System.nanoTime()` before and after `m.invoke`, and print the difference. You've written your first aspect.
:::

::: remember
Say in the constructor what you need. The container brings it, one of each. Proxies work only from outside.
:::
