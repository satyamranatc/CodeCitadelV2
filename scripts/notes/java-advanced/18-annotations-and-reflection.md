# Annotations and Reflection
> What an @ really does (nothing by itself), how a program can look at its own classes, and how to write your own @NotBlank.
---
## Spring is full of @
`@RestController`, `@Autowired`, `@Entity`, `@Test`. It feels like magic words. The truth is sobering: **an annotation does nothing at all.** It's a sticky note on your code. Something else must come along, read it, and act.

@art graph
{"nodes":["You stick a note on a class","The program starts","Spring looks at all classes","It sees the note and acts"],"links":[[0,1,""],[1,2,"reflection"],[2,3,""]]}
The note is the annotation. The reading is reflection. The acting is the framework.
@end

::: class
"Fragile" on a parcel. The label doesn't protect the glass. The postman who reads it does. In a post office where nobody can read, the label is worth nothing.
:::

## Annotations you know already
| Annotation | Who reads it | What happens |
|---|---|---|
| `@Override` | the compiler | an error if nothing is overridden |
| `@Deprecated` | the compiler, your editor | a warning and a line through the name |
| `@FunctionalInterface` | the compiler | an error with two abstract methods |
| `@Test` | JUnit, while running | the method is run as a test |
| `@Entity` | Hibernate, while running | the class becomes a table |

## Reflection: a class looks in the mirror
Normally you write `student.getName()`, and the compiler knows everything. With **reflection** a program can ask at run time: which fields do you have? Which methods? Call this one!

```run
class Student {
    private String name = "Asha";
    private int marks = 82;
    public String greet(String word) { return word + ", " + name; }
}

Object o = new Student();
Class<?> c = o.getClass();
System.out.println(c.getSimpleName());
for (var f : c.getDeclaredFields()) System.out.println("field " + f.getName() + ", " + f.getType().getSimpleName());

var greet = c.getMethod("greet", String.class);
greet.setAccessible(true);
System.out.println(greet.invoke(o, "Namaste"));

var name = c.getDeclaredField("name");
name.setAccessible(true);
name.set(o, "Ravi");
System.out.println(greet.invoke(o, "Namaste"));
```

We called a method by its *name as text*, and even changed a private field. That's how Jackson fills your object from JSON, and how Hibernate fills an entity from a row. They've never seen your class before.

### Object to JSON in eight lines
```run
class Student { private String name = "Asha"; private int marks = 82; private boolean paid = true; }

static String json(Object o) throws Exception {
    List<String> parts = new ArrayList<>();
    for (var f : o.getClass().getDeclaredFields()) {
        f.setAccessible(true);
        Object v = f.get(o);
        parts.add("\"" + f.getName() + "\": " + (v instanceof String ? "\"" + v + "\"" : v));
    }
    return "{" + String.join(", ", parts) + "}";
}

System.out.println(json(new Student()));
```

It works for *every* class. The real Jackson does much more (lists, dates, quotes inside text), but the heart is this.

## Your own annotation
Let's build `@NotBlank` and `@Min`, the way Spring's validation has them. Three steps.

@art flow
{"items":[["1. Write the note","@interface, with the values it can carry"],["2. Stick it on","on fields, methods or classes"],["3. Write the reader","that looks for the notes and acts"]]}
Beginners forget step three, and then wonder why nothing happens.
@end

```run
import java.lang.annotation.*;

@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.FIELD)
@interface NotBlank { String message() default "must not be empty"; }

@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.FIELD)
@interface Min { int value(); }

class SignUp {
    @NotBlank(message = "Please tell us your name") String name;
    @NotBlank String city;
    @Min(16) int age;
    SignUp(String name, String city, int age) { this.name = name; this.city = city; this.age = age; }
}

static List<String> check(Object o) throws Exception {
    List<String> wrong = new ArrayList<>();
    for (var f : o.getClass().getDeclaredFields()) {
        f.setAccessible(true);
        Object v = f.get(o);
        NotBlank nb = f.getAnnotation(NotBlank.class);
        if (nb != null && (v == null || v.toString().isBlank())) wrong.add(f.getName() + ": " + nb.message());
        Min min = f.getAnnotation(Min.class);
        if (min != null && (int) v < min.value()) wrong.add(f.getName() + ": must be at least " + min.value());
    }
    return wrong;
}

System.out.println(check(new SignUp("Asha", "Indore", 19)));
System.out.println(check(new SignUp(" ", null, 12)));
```

You've just built a small version of Bean Validation. In Spring you write `@Valid` in front of the parameter, and exactly this happens, with a 400 as the answer.

### The notes on the notes
| Meta-annotation | Says |
|---|---|
| `@Retention(RUNTIME)` | keep it until the program runs. Otherwise reflection can't see it |
| `@Retention(SOURCE)` | only for the compiler, like `@Override` |
| `@Target(METHOD)` | where it may be stuck |
| `@Inherited` | subclasses have it too |

::: mistake
Forgetting `@Retention(RetentionPolicy.RUNTIME)`. The default keeps the note in the file but throws it away while loading. Your reader finds nothing, and there is no error at all.
:::

### Notes made of notes
An annotation can carry others. `@RestController` is simply `@Controller` and `@ResponseBody` in one. And `@SpringBootApplication` is three:

@art nest
{"layers":[["@SpringBootApplication","one word over your main class"],["holds","@Configuration: here are settings and beans\n@ComponentScan: look for classes in this package\n@EnableAutoConfiguration: set up what you find"]]}
So when you don't understand one, hold Ctrl (or Cmd) and click it. Look at what it's made of.
@end

## A tiny router
`@GetMapping("/students")` connects a path with a method. Can we do that ourselves? Of course:

```run
import java.lang.annotation.*;
import java.lang.reflect.*;

@Retention(RetentionPolicy.RUNTIME) @interface Get { String value(); }

class StudentController {
    @Get("/students") public String all() { return "[Asha, Ravi]"; }
    @Get("/hello") public String hello() { return "Namaste!"; }
    public String helper() { return "nobody can reach me"; }
}

Object controller = new StudentController();
Map<String, Method> routes = new TreeMap<>();
for (Method m : controller.getClass().getDeclaredMethods()) {
    Get g = m.getAnnotation(Get.class);
    if (g != null) { m.setAccessible(true); routes.put(g.value(), m); }
}

System.out.println(routes.keySet());
for (String path : List.of("/hello", "/students", "/secret")) {
    Method m = routes.get(path);
    System.out.println(path + " -> " + (m == null ? "404" : m.invoke(controller)));
}
```

Look at this for a while. It's the moment when Spring stops being magic.

## The price
| Reflection is | So |
|---|---|
| slower than a normal call | frameworks do it once at the start and remember the result |
| blind for the compiler | a typing mistake in a name shows up only while running |
| able to open private things | use it in tools, not in your business code |

That's also why a Spring app needs some seconds to start: it looks at many classes and builds everything. **GraalVM native images** do this work at build time instead, and start in a blink.

::: ask Should you use reflection in your own app?
Almost never. An interface or a lambda is nearly always better. But you should *understand* it, because your frameworks live from it, and their error messages speak its language.
:::

### A "stupid" question: what does an annotation do, then?
By itself: nothing at all. It's a sticker. Somebody has to come along and read it. In Spring that somebody runs through your classes at the start.

## Check yourself
::: ask What does an annotation do by itself?
Nothing. It's information. The compiler or a program that reads it by reflection does something with it.
:::
::: ask Your own annotation isn't found at run time. Why?
Most likely `@Retention(RetentionPolicy.RUNTIME)` is missing. Or you're asking the wrong thing: the class instead of the method.
:::
::: ask How does Jackson write to a private field?
By reflection: it finds a setter, a constructor or the field itself, and makes it accessible. For records it calls the constructor.
:::
::: try Add `@MaxLength(10)` to the sign-up checker.
The annotation with `int value()`, and in the reader: `if (max != null && v != null && v.toString().length() > max.value())`.
:::

::: remember
An annotation is a note. Reflection reads it. The framework acts. Note, reader, action: always ask who reads it.
:::
