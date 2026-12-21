import type { InterviewQuestion } from "../interview-bank";

export const JAVA_EXTRA: InterviewQuestion[] = [
  // ==================== CORE JAVA & JVM (java-21 .. java-38) ====================
  {
    id: "java-21",
    topic: "Core Java & JVM",
    difficulty: "easy",
    askedAt: ["TCS Indore", "Infosys Indore", "Yash Technologies"],
    q: "What is the difference between JDK, JRE, and JVM?",
    a: "JVM (Java Virtual Machine) is the runtime engine that loads, verifies, and executes bytecode (`.class` files) via JIT compilation, making Java platform-independent. JRE (Java Runtime Environment) bundles the JVM plus core runtime libraries (`java.base`, etc.) needed to run Java programs. JDK (Java Development Kit) is the full superset containing the JRE plus development tools like `javac`, `javadoc`, `jdb`, and `jstack`. Since Java 11, Oracle ships only the JDK and lets you build custom minimal runtimes with `jlink`.",
  },
  {
    id: "java-22",
    topic: "Core Java & JVM",
    difficulty: "medium",
    askedAt: ["Impetus", "InfoBeans", "Yash Technologies"],
    q: "Explain the Java ClassLoader hierarchy and the Parent Delegation Model.",
    a: "Java loads classes on demand through three built-in ClassLoaders: Bootstrap ClassLoader (native C++, loads `java.base` core classes), Platform ClassLoader (formerly Extension, loads platform modules like `java.sql`), and Application/System ClassLoader (loads classpath/module-path classes). Under the Parent Delegation Model, a loader first delegates class lookup to its parent before trying to load the class itself. This guarantees security (a user cannot spoof `java.lang.String`) and avoids duplicate loading of core classes.",
    tip: "Mention that JDBC drivers (SPI via `ServiceLoader`) and Tomcat webapps intentionally break parent delegation using the Thread Context ClassLoader (TCCL).",
  },
  {
    id: "java-23",
    topic: "Core Java & JVM",
    difficulty: "medium",
    askedAt: ["Impetus", "InfoBeans", "Infosys Indore"],
    q: "What is the difference between Stack, Heap, and Metaspace in JVM memory?",
    a: "Each thread has its own Stack storing stack frames (local primitive variables, object references, and method call state); overflowing it throws `StackOverflowError`. The Heap is shared across all threads and stores all object instances and arrays (divided into Young/Eden, Survivor, and Old generations); exhausting it throws `OutOfMemoryError: Java heap space`. Metaspace (which replaced PermGen in Java 8) lives in native OS memory and stores class metadata, method bytecode, and runtime constant pools, growing dynamically unless capped via `-XX:MaxMetaspaceSize`.",
  },
  {
    id: "java-24",
    topic: "Core Java & JVM",
    difficulty: "easy",
    askedAt: ["InfoBeans", "Systematix", "TCS Indore"],
    q: "Is Java pass-by-value or pass-by-reference? What happens when you pass an object to a method?",
    a: "Java is strictly pass-by-value. For primitives, the actual value is copied. For objects, the value of the reference (memory pointer) is copied into the method parameter. Therefore, mutating the object's fields inside the method is visible to the caller, but reassigning the parameter to a `new` object only changes the local copy of the reference and never affects the caller's variable.",
    code: `static void mutate(StringBuilder sb) {
    sb.append(" Indore");      // mutates caller's object
    sb = new StringBuilder("Replaced"); // only reassigns local copy
}
public static void main(String[] args) {
    StringBuilder s = new StringBuilder("Hello");
    mutate(s);
    System.out.println(s); // Prints: Hello Indore
}`,
    lang: "java",
  },
  {
    id: "java-25",
    topic: "Core Java & JVM",
    difficulty: "medium",
    askedAt: ["Impetus", "InfoBeans", "TCS Indore"],
    q: "What is autoboxing, and why does `Integer a = 127; Integer b = 127; a == b` return `true` while `128 == 128` returns `false`?",
    a: "Autoboxing automatically converts primitives (`int`) to wrapper objects (`Integer`) via `Integer.valueOf()`. The JVM caches `Integer` instances in the range `-128` to `127` (configurable upper bound via `-XX:AutoBoxCacheMax`). So `127` reuses the exact same cached object reference (`==` is `true`), whereas `128` allocates two distinct `Integer` objects on the heap (`==` is `false`). Always use `.equals()` for wrapper comparisons.",
    code: `Integer a = 127, b = 127;
Integer x = 128, y = 128;
System.out.println(a == b);      // true (cached)
System.out.println(x == y);      // false (distinct objects)
System.out.println(x.equals(y)); // true (value equality)`,
    lang: "java",
    tip: "Also watch out for `NullPointerException` when unboxing a `null` wrapper (e.g., `Integer n = null; int v = n;`).",
  },
  {
    id: "java-26",
    topic: "Core Java & JVM",
    difficulty: "easy",
    askedAt: ["Yash Technologies", "Systematix", "Infosys Indore"],
    q: "How does the String Constant Pool (SCP) work, and what does `String.intern()` do?",
    a: "The String Constant Pool is a special area inside the Heap (moved out of PermGen in Java 7) that deduplicates string literals to save memory. Creating a literal like `\"Indore\"` reuses an existing pooled instance, while `new String(\"Indore\")` forces a new heap object outside the pool. Calling `str.intern()` returns the canonical reference from the SCP (adding `str` to the pool if not already present).",
    code: `String s1 = "Indore";
String s2 = new String("Indore");
System.out.println(s1 == s2);          // false
System.out.println(s1 == s2.intern()); // true`,
    lang: "java",
  },
  {
    id: "java-27",
    topic: "Core Java & JVM",
    difficulty: "easy",
    askedAt: ["TCS Indore", "Systematix", "InfoBeans"],
    q: "What is the difference between `==` and `.equals()` in Java?",
    a: "`==` compares raw values for primitives and memory references (object identity) for reference types. `.equals()` is a method on `java.lang.Object` that defaults to `==`, but classes like `String`, `Integer`, `LocalDate`, and `record` override it to check logical/content equality. Use `Objects.equals(a, b)` when either operand may be `null` to prevent `NullPointerException`.",
  },
  {
    id: "java-28",
    topic: "Core Java & JVM",
    difficulty: "medium",
    askedAt: ["Impetus", "InfoBeans", "Yash Technologies"],
    q: "What are the 5 rules to create a truly Immutable class in Java?",
    a: "1) Declare the class `final` so it cannot be subclassed. 2) Make all fields `private final`. 3) Provide no setter methods. 4) Perform defensive copying of mutable inputs in the constructor (e.g., `List`, `Date`, arrays). 5) Return defensive copies (or unmodifiable views like `List.copyOf()`) from getters so callers cannot mutate internal state. In Java 16+, `record` handles boilerplate, but you still need defensive copying for mutable components in a compact constructor.",
    code: `public final class Employee {
    private final String name;
    private final List<String> skills;

    public Employee(String name, List<String> skills) {
        this.name = name;
        this.skills = List.copyOf(skills); // defensive immutable copy
    }
    public String getName() { return name; }
    public List<String> getSkills() { return skills; }
}`,
    lang: "java",
    tip: "Immutable objects are inherently thread-safe, safe as `HashMap` keys, and eliminate defensive copying in callers.",
  },
  {
    id: "java-29",
    topic: "Core Java & JVM",
    difficulty: "easy",
    askedAt: ["InfoBeans", "TCS Indore", "Infosys Indore"],
    q: "What is the difference between an Abstract Class and an Interface in modern Java (Java 8+)?",
    a: "An abstract class can hold instance state (non-final fields), constructors, and any access modifier, and a class can extend only one abstract class (`is-a` relationship). An interface supports multiple inheritance of type (`can-do` capability), its fields are implicitly `public static final`, and it has no constructors. Since Java 8, interfaces support `default` and `static` methods (for backward-compatible API evolution), and Java 9 added `private` helper methods to share logic between default methods.",
  },
  {
    id: "java-30",
    topic: "Core Java & JVM",
    difficulty: "easy",
    askedAt: ["Yash Technologies", "Systematix", "TCS Indore"],
    q: "Explain Method Overloading vs Method Overriding, and what are Covariant Return Types?",
    a: "Overloading (compile-time polymorphism) defines multiple methods with the same name but different parameter lists (type, count, or order) in the same class; return type alone cannot distinguish overloads. Overriding (runtime polymorphism) redefines an inherited instance method in a subclass with the same signature and compatible access (cannot narrow visibility or throw broader checked exceptions). A covariant return type allows an overriding method to return a more specific subtype of the parent method's return type.",
    code: `class Animal {
    Animal create() { return new Animal(); }
}
class Dog extends Animal {
    @Override
    Dog create() { return new Dog(); } // covariant return type
}`,
    lang: "java",
  },
  {
    id: "java-31",
    topic: "Core Java & JVM",
    difficulty: "easy",
    askedAt: ["Infosys Indore", "InfoBeans", "Systematix"],
    q: "What is the difference between Static Binding and Dynamic Binding? Why can't `private`, `static`, or `final` methods be overridden?",
    a: "Static (early) binding resolves method calls at compile time using the reference type—this applies to `private`, `static`, `final` methods, and overloaded methods. Dynamic (late) binding resolves overridden instance method calls at runtime using the actual object type via the vtable. `private` methods aren't visible to subclasses, `final` methods explicitly forbid overriding, and `static` methods belong to the class (redeclaring one in a subclass is method hiding, not overriding).",
  },
  {
    id: "java-32",
    topic: "Core Java & JVM",
    difficulty: "easy",
    askedAt: ["TCS Indore", "Systematix"],
    q: "How do `this` and `super` differ, and what are the rules for `this()` and `super()` constructor chaining?",
    a: "`this` refers to the current object instance; `super` refers to the immediate parent class instance to access hidden fields or overridden methods. `this(...)` invokes another constructor in the same class, while `super(...)` invokes a parent constructor. Traditionally, `this()` or `super()` must be the first statement in a constructor, so you cannot use both in the same constructor (Java 22+ preview/flexible constructor bodies relax this for validation before `super()`).",
  },
  {
    id: "java-33",
    topic: "Core Java & JVM",
    difficulty: "medium",
    askedAt: ["Impetus", "Yash Technologies", "InfoBeans"],
    q: "In what exact order do static blocks, instance initializer blocks, and constructors execute across a parent-child hierarchy?",
    a: "1) Parent `static` fields & `static` blocks (once when the class is first loaded). 2) Child `static` fields & `static` blocks. 3) Parent instance fields & instance initializer blocks. 4) Parent constructor body. 5) Child instance fields & instance initializer blocks. 6) Child constructor body.",
    code: `class Parent {
    static { System.out.print("1 "); }
    { System.out.print("3 "); }
    Parent() { System.out.print("4 "); }
}
class Child extends Parent {
    static { System.out.print("2 "); }
    { System.out.print("5 "); }
    Child() { System.out.print("6"); }
}
// new Child() prints: 1 2 3 4 5 6`,
    lang: "java",
  },
  {
    id: "java-34",
    topic: "Core Java & JVM",
    difficulty: "medium",
    askedAt: ["InfoBeans", "Impetus", "Infosys Indore"],
    q: "What is the difference between Shallow Copy and Deep Copy? Why are Copy Constructors preferred over `Object.clone()`?",
    a: "A shallow copy duplicates the top-level object and copies references to nested mutable objects (so both copies share nested state). A deep copy recursively duplicates nested mutable objects so the two graphs are completely independent. `Object.clone()` is error-prone because `Cloneable` is a broken marker interface without a `clone()` method, bypasses constructors, fails cleanly with `final` fields, and requires casting. Copy constructors or static factory methods (`User.copyOf(other)`) are type-safe and explicit.",
    tip: "Quote Effective Java (Item 13): avoid `Cloneable` in new code unless cloning arrays (`int[].clone()`).",
  },
  {
    id: "java-35",
    topic: "Core Java & JVM",
    difficulty: "medium",
    askedAt: ["InfoBeans", "Yash Technologies"],
    q: "How are Java `enum`s more powerful than C/C++ enums? Can an `enum` have fields, constructors, and abstract methods?",
    a: "Every Java `enum` is a full-fledged class implicitly extending `java.lang.Enum` (so it cannot extend another class, though it can implement interfaces). It can declare fields, private constructors, concrete methods, and even constant-specific abstract method implementations—great for clean Strategy-style dispatch without `switch` statements.",
    code: `enum Operation {
    ADD { public int apply(int a, int b) { return a + b; } },
    MUL { public int apply(int a, int b) { return a * b; } };
    public abstract int apply(int a, int b);
}`,
    lang: "java",
  },
  {
    id: "java-36",
    topic: "Core Java & JVM",
    difficulty: "medium",
    askedAt: ["Impetus", "InfoBeans", "Yash Technologies"],
    q: "What are Sealed Classes (`sealed` / `permits`) introduced in Java 17, and why are they useful?",
    a: "A `sealed` class or interface explicitly restricts which classes can extend or implement it via the `permits` clause. Every permitted subclass must be `final`, `sealed`, or `non-sealed`. Combined with `record`s and Pattern Matching for `switch`, sealed hierarchies enable Algebraic Data Types (ADTs) where the compiler verifies exhaustiveness without needing a `default` branch.",
    code: `public sealed interface PaymentResult permits Success, Failure {}
public record Success(String txnId) implements PaymentResult {}
public record Failure(String reason) implements PaymentResult {}`,
    lang: "java",
  },
  {
    id: "java-37",
    topic: "Core Java & JVM",
    difficulty: "medium",
    askedAt: ["Impetus", "InfoBeans", "Infosys Indore"],
    q: "Explain Pattern Matching for `instanceof` (Java 16) and `switch` (Java 21) with guarded `when` clauses.",
    a: "Pattern matching combines type testing, casting, and binding into a single expression, eliminating verbose boilerplate casts. In Java 21, `switch` supports type patterns, `null` cases, record deconstruction patterns, and `when` guards for refined conditions—plus exhaustiveness checking on sealed types.",
    code: `static String describe(Object obj) {
    return switch (obj) {
        case null -> "empty";
        case String s when s.length() > 5 -> "Long string: " + s;
        case String s -> "Short string: " + s;
        case Integer i -> "Int: " + (i * 2);
        default -> "Other";
    };
}`,
    lang: "java",
    tip: "Mention that `case null` inside `switch` prevents the classic `NullPointerException` on null switch selectors.",
  },
  {
    id: "java-38",
    topic: "Core Java & JVM",
    difficulty: "easy",
    askedAt: ["TCS Indore", "Systematix", "InfoBeans"],
    q: "What are Text Blocks (`\"\"\"`) in Java 15+, and how does indentation stripping work?",
    a: "Text blocks are multi-line string literals delimited by triple double-quotes (`\"\"\"`), ideal for embedded SQL, JSON, or HTML without ugly `\\n` and `\"` escapes. The compiler automatically strips incidental leading whitespace based on the leftmost non-whitespace character (or the position of the closing `\"\"\"`), and normalizes line endings to `\\n`.",
  },

  // ==================== COLLECTIONS & GENERICS (java-39 .. java-51) ====================
  {
    id: "java-39",
    topic: "Collections & Generics",
    difficulty: "easy",
    askedAt: ["TCS Indore", "Infosys Indore", "Systematix"],
    q: "Compare `ArrayList`, `LinkedList`, and `Vector` in Java.",
    a: "`ArrayList` is backed by a resizable array (grows by 1.5x): O(1) random access by index, amortized O(1) append, O(n) middle insert/delete, not synchronized. `LinkedList` is a doubly linked list: O(n) random access, O(1) insert/delete at ends (also implements `Deque`), higher memory overhead per node. `Vector` is a legacy synchronized resizable array (grows by 2x) that locks every method—avoid it in favor of `ArrayList` or `CopyOnWriteArrayList` / `Collections.synchronizedList`.",
  },
  {
    id: "java-40",
    topic: "Collections & Generics",
    difficulty: "easy",
    askedAt: ["InfoBeans", "Yash Technologies", "TCS Indore"],
    q: "Compare `HashSet`, `LinkedHashSet`, and `TreeSet`.",
    a: "`HashSet` (backed by `HashMap`) gives O(1) average add/remove/contains, no ordering guarantee, and allows one `null`. `LinkedHashSet` (backed by `LinkedHashMap`) maintains insertion order with O(1) operations and slight memory overhead for doubly linked pointers. `TreeSet` (backed by `TreeMap`, a Red-Black Tree) keeps elements sorted via `Comparable`/`Comparator` with O(log n) operations and disallows `null` (throws `NullPointerException` on comparison).",
  },
  {
    id: "java-41",
    topic: "Collections & Generics",
    difficulty: "medium",
    askedAt: ["Impetus", "InfoBeans", "Yash Technologies"],
    q: "Compare `HashMap`, `Hashtable`, and `ConcurrentHashMap` in Java 8+.",
    a: "`HashMap` is unsynchronized, fast, and allows one `null` key and multiple `null` values. `Hashtable` is legacy and synchronizes every method on the entire map object (severe contention), disallowing `null` keys/values. `ConcurrentHashMap` (Java 8+) replaced segment locking with lock-free reads (`volatile` nodes) and fine-grained CAS + `synchronized` locking on only the head node of a single bucket on writes, disallowing `null` keys/values to avoid ambiguity in concurrent `get()` calls.",
    tip: "Explain why `ConcurrentHashMap` forbids `null` values: if `map.get(k)` returned `null`, another thread wouldn't know if the key was absent or mapped to `null`.",
  },
  {
    id: "java-42",
    topic: "Collections & Generics",
    difficulty: "medium",
    askedAt: ["Impetus", "InfoBeans", "Systematix"],
    q: "How does `LinkedHashMap` support access-order mode, and how do you build a quick LRU Cache with it?",
    a: "`LinkedHashMap` maintains a doubly linked list across all entries. Passing `accessOrder = true` to its constructor moves an entry to the tail whenever `get()` or `put()` accesses it. Overriding `removeEldestEntry()` to return `size() > capacity` automatically evicts the least recently used entry from the head in O(1) time.",
    code: `class LruCache<K, V> extends LinkedHashMap<K, V> {
    private final int capacity;
    LruCache(int capacity) {
        super(capacity, 0.75f, true); // accessOrder = true
        this.capacity = capacity;
    }
    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > capacity;
    }
}`,
    lang: "java",
  },
  {
    id: "java-43",
    topic: "Collections & Generics",
    difficulty: "medium",
    askedAt: ["InfoBeans", "Impetus", "Infosys Indore"],
    q: "What is the difference between Fail-Fast and Fail-Safe iterators?",
    a: "Fail-Fast iterators (`ArrayList`, `HashMap`, `HashSet`) check an internal `modCount` against `expectedModCount` on every step and immediately throw `ConcurrentModificationException` if the collection is structurally modified outside the iterator. Fail-Safe (weakly consistent) iterators (`CopyOnWriteArrayList`, `ConcurrentHashMap`) either iterate over a snapshot copy or tolerate concurrent updates without throwing CME, though they may not reflect every concurrent change.",
    tip: "Note that the JDK docs actually prefer the term 'weakly consistent' over 'fail-safe' for `ConcurrentHashMap`.",
  },
  {
    id: "java-44",
    topic: "Collections & Generics",
    difficulty: "easy",
    askedAt: ["Yash Technologies", "Systematix", "TCS Indore"],
    q: "What causes `ConcurrentModificationException` in a single-threaded loop, and what are 3 safe ways to remove elements while iterating?",
    a: "Calling `list.remove(item)` inside an enhanced `for-each` loop modifies the list's `modCount` directly while the hidden `Iterator` expects the old `modCount`, triggering `ConcurrentModificationException`. Safe alternatives: 1) `list.removeIf(x -> condition)` (Java 8+, cleanest), 2) Explicit `Iterator.remove()`, or 3) Collecting kept elements into a new list via Streams.",
    code: `List<String> cities = new ArrayList<>(List.of("Indore", "Bhopal", "Ujjain"));
// Safest & cleanest in Java 8+:
cities.removeIf(c -> c.startsWith("B"));

// Or using Iterator explicitly:
Iterator<String> it = cities.iterator();
while (it.hasNext()) {
    if (it.next().equals("Ujjain")) it.remove();
}`,
    lang: "java",
  },
  {
    id: "java-45",
    topic: "Collections & Generics",
    difficulty: "medium",
    askedAt: ["Impetus", "InfoBeans", "Yash Technologies"],
    q: "How does `PriorityQueue` work internally in Java, and what are its time complexities?",
    a: "`PriorityQueue` is an unbounded priority queue backed by a resizable array representing a binary min-heap (smallest element at index 0 by natural order or custom `Comparator`). `offer()`/`add()` and `poll()` take O(log n), `peek()` takes O(1), and `remove(Object)`/`contains()` take O(n). It is not thread-safe (use `PriorityBlockingQueue` for concurrency) and does not permit `null`.",
    code: `// Max-heap for Top-K problems
PriorityQueue<Integer> maxHeap = new PriorityQueue<>(Comparator.reverseOrder());
maxHeap.offer(10); maxHeap.offer(40); maxHeap.offer(25);
System.out.println(maxHeap.poll()); // 40`,
    lang: "java",
  },
  {
    id: "java-46",
    topic: "Collections & Generics",
    difficulty: "easy",
    askedAt: ["InfoBeans", "Infosys Indore", "Yash Technologies"],
    q: "What is the difference between `Collections.unmodifiableList()` and `List.of()` (Java 9+)?",
    a: "`Collections.unmodifiableList(src)` only wraps `src` in a read-only view: if someone mutates the backing `src` list, the view changes too, and it allows `null` elements. `List.of(...)` (and `List.copyOf(src)`) creates a truly immutable, compact list with no exposed backing list and throws `NullPointerException` on `null` elements.",
    tip: "Both throw `UnsupportedOperationException` on `add()`, `remove()`, or `set()`.",
  },
  {
    id: "java-47",
    topic: "Collections & Generics",
    difficulty: "medium",
    askedAt: ["Impetus", "InfoBeans", "Yash Technologies"],
    q: "What is Generics Type Erasure in Java, and what limitations does it cause?",
    a: "To preserve backward compatibility with pre-Java 5 bytecode, the compiler erases generic type parameters at compile time—replacing unbounded `T` with `Object` (or bounded `<T extends Number>` with `Number`) and inserting casts and synthetic bridge methods where needed. Consequently, at runtime `List<String>` and `List<Integer>` share the same class (`List.class`), and you cannot do `new T()`, `new T[]`, `instanceof List<String>`, or use primitives like `List<int>`.",
  },
  {
    id: "java-48",
    topic: "Collections & Generics",
    difficulty: "hard",
    askedAt: ["Impetus", "InfoBeans"],
    q: "Explain Bounded Wildcards (`? extends T` vs `? super T`) and the PECS rule.",
    a: "Generics are invariant (`List<Integer>` is NOT a subtype of `List<Number>`). Wildcards restore flexibility using Joshua Bloch's PECS rule—**Producer Extends, Consumer Super**: use `? extends T` when a collection only produces/reads `T` values (you cannot safely add to it except `null`), and `? super T` when a collection consumes/accepts `T` values (reading only guarantees `Object`).",
    code: `// Copies from producer (extends) into consumer (super)
static <T> void copy(List<? extends T> src, List<? super T> dest) {
    for (T item : src) {
        dest.add(item);
    }
}`,
    lang: "java",
    tip: "Cite `Collections.copy(List<? super T> dest, List<? extends T> src)` from the JDK as the textbook PECS example.",
  },
  {
    id: "java-49",
    topic: "Collections & Generics",
    difficulty: "medium",
    askedAt: ["Impetus", "Yash Technologies"],
    q: "When would you choose `WeakHashMap`, `IdentityHashMap`, or `EnumMap` over a regular `HashMap`?",
    a: "`WeakHashMap` holds keys via `WeakReference`s so entries are automatically garbage-collected once no strong reference to the key exists—ideal for metadata caches. `IdentityHashMap` compares keys using reference equality (`==`) instead of `.equals()`, useful in serialization/object-graph traversal. `EnumMap` is backed by a flat array indexed by `enum.ordinal()`, giving ultra-fast O(1) lookup with minimal memory footprint.",
  },
  {
    id: "java-50",
    topic: "Collections & Generics",
    difficulty: "medium",
    askedAt: ["InfoBeans", "Systematix", "TCS Indore"],
    q: "What are the subtle traps when comparing `Arrays.asList()` and `List.of()`?",
    a: "`Arrays.asList(arr)` returns a fixed-size list backed directly by the original array: `add()`/`remove()` throw `UnsupportedOperationException`, but `set()` is allowed and mutates the underlying array (and vice versa), plus it permits `null`. `List.of(arr)` is completely unmodifiable (`set()` also throws), rejects `null`, and is decoupled from external mutation.",
    code: `String[] arr = {"A", "B"};
List<String> fixed = Arrays.asList(arr);
fixed.set(0, "Z"); // Works! arr[0] is now "Z"
// fixed.add("C"); // Throws UnsupportedOperationException`,
    lang: "java",
  },
  {
    id: "java-51",
    topic: "Collections & Generics",
    difficulty: "medium",
    askedAt: ["Impetus", "Infosys Indore"],
    q: "How does `TreeMap` work internally, and what extra capabilities does `NavigableMap` provide?",
    a: "`TreeMap` is backed by a self-balancing Red-Black Tree guaranteeing O(log n) `get`, `put`, and `remove` in sorted key order. Because it implements `NavigableMap`, it supports efficient range and proximity queries like `floorKey()`, `ceilingKey()`, `higherKey()`, `subMap()`, and `descendingMap()`—widely used for time-series windows, leaderboards, and consistent hashing rings.",
  },

  // ==================== STREAMS, FUNCTIONAL & EXCEPTIONS (java-52 .. java-63) ====================
  {
    id: "java-52",
    topic: "Streams & Functional",
    difficulty: "easy",
    askedAt: ["TCS Indore", "InfoBeans", "Yash Technologies"],
    q: "What are the 4 core built-in Functional Interfaces in `java.util.function`?",
    a: "1) `Predicate<T>`: takes `T`, returns `boolean` (`test`)—used in `filter()`. 2) `Function<T, R>`: takes `T`, returns `R` (`apply`)—used in `map()`. 3) `Consumer<T>`: takes `T`, returns `void` (`accept`)—used in `forEach()`. 4) `Supplier<T>`: takes nothing, returns `T` (`get`)—used for lazy factories like `Optional.orElseGet()`.",
    code: `Predicate<Integer> isEven = n -> n % 2 == 0;
Function<String, Integer> len = String::length;
Consumer<String> log = System.out::println;
Supplier<Double> rand = Math::random;`,
    lang: "java",
  },
  {
    id: "java-53",
    topic: "Streams & Functional",
    difficulty: "easy",
    askedAt: ["InfoBeans", "Impetus", "Yash Technologies"],
    q: "What is the difference between `map()` and `flatMap()` in Java Streams?",
    a: "`map()` performs a 1-to-1 transformation, turning each element into one new element (producing `Stream<Stream<T>>` if the mapper returns a stream). `flatMap()` performs a 1-to-many transformation and flattens all inner streams into a single continuous `Stream<T>`—essential for nested lists or splitting sentences into words.",
    code: `List<List<String>> nested = List.of(List.of("Java", "Spring"), List.of("SQL", "Kafka"));
List<String> flat = nested.stream()
    .flatMap(Collection::stream)
    .toList(); // [Java, Spring, SQL, Kafka]`,
    lang: "java",
    tip: "Mention that `Optional.flatMap()` works the same way to avoid `Optional<Optional<T>>` when chaining methods that return `Optional`.",
  },
  {
    id: "java-54",
    topic: "Streams & Functional",
    difficulty: "easy",
    askedAt: ["TCS Indore", "Infosys Indore", "InfoBeans"],
    q: "Explain Intermediate vs Terminal Stream operations and Lazy Evaluation.",
    a: "Intermediate operations (`filter`, `map`, `sorted`, `distinct`) return a new `Stream` and are completely lazy—nothing executes when you chain them. Execution only begins when a terminal operation (`toList`, `collect`, `count`, `forEach`, `findFirst`) is invoked. Lazy evaluation enables loop fusion and short-circuiting: `findFirst()` or `anyMatch()` stops processing elements as soon as a match is found.",
  },
  {
    id: "java-55",
    topic: "Streams & Functional",
    difficulty: "medium",
    askedAt: ["Impetus", "InfoBeans"],
    q: "What is the difference between `Stream.reduce()` and `Stream.collect()`?",
    a: "`reduce()` performs an **immutable reduction** by repeatedly combining elements with an associative binary operator to produce a single value (e.g., sum, max). `collect()` performs a **mutable reduction** into a mutable container (`List`, `Map`, `StringBuilder`) using a `Supplier`, `Accumulator`, and `Combiner`—making it far more efficient for building collections and safe for parallel streams.",
    code: `int sum = List.of(1, 2, 3, 4).stream().reduce(0, Integer::sum);
String joined = List.of("A", "B", "C").stream().collect(Collectors.joining("-"));`,
    lang: "java",
  },
  {
    id: "java-56",
    topic: "Streams & Functional",
    difficulty: "hard",
    askedAt: ["Impetus", "InfoBeans", "Yash Technologies"],
    q: "How do Parallel Streams work under the hood, and what are the major pitfalls of using `.parallelStream()`?",
    a: "Parallel streams split data using a `Spliterator` and execute tasks on the shared JVM-wide `ForkJoinPool.commonPool()`. Pitfalls: 1) Blocking I/O (DB/HTTP calls) inside a parallel stream starves the common pool for the entire application. 2) Small datasets or poor-splitting sources (`LinkedList`, `Stream.iterate`) run slower due to fork/join overhead. 3) Mutating shared non-thread-safe state causes race conditions. Use parallel streams only for large, CPU-bound, stateless workloads on array-backed data.",
    tip: "If you need parallel I/O in Java 21+, use Virtual Threads (`Executors.newVirtualThreadPerTaskExecutor()`) instead of parallel streams.",
  },
  {
    id: "java-57",
    topic: "Streams & Functional",
    difficulty: "easy",
    askedAt: ["Systematix", "InfoBeans", "TCS Indore"],
    q: "What are the 4 types of Method References (`::`) in Java?",
    a: "Method references are compact shorthand for lambdas that merely call an existing method: 1) Static method: `Integer::parseInt`. 2) Instance method of a specific object: `System.out::println`. 3) Instance method of an arbitrary object of a type: `String::toLowerCase`. 4) Constructor reference: `ArrayList::new`.",
    code: `List<String> names = List.of("alice", "bob");
List<String> upper = names.stream()
    .map(String::toUpperCase)      // arbitrary instance method
    .collect(Collectors.toCollection(ArrayList::new)); // constructor ref`,
    lang: "java",
  },
  {
    id: "java-58",
    topic: "Exception Handling",
    difficulty: "medium",
    askedAt: ["InfoBeans", "Yash Technologies", "Infosys Indore"],
    q: "How does `try-with-resources` work with `AutoCloseable`, and in what order are multiple resources closed?",
    a: "Any resource implementing `AutoCloseable` (or `Closeable`) declared in `try (...)` is automatically closed when the block exits—normally or via an exception—eliminating resource leaks. Multiple resources are closed in **reverse order** of their declaration (LIFO). Since Java 9, you can also pass existing effectively final resource variables directly into `try (conn; stmt)`.",
    code: `try (BufferedReader br = new BufferedReader(new FileReader("data.txt"))) {
    System.out.println(br.readLine());
} // br.close() is guaranteed even if readLine() throws`,
    lang: "java",
  },
  {
    id: "java-59",
    topic: "Exception Handling",
    difficulty: "medium",
    askedAt: ["Impetus", "InfoBeans"],
    q: "What are Suppressed Exceptions in `try-with-resources`?",
    a: "In a classic `try-finally` block, if both `try` and `finally` throw an exception, the `finally` exception silently masks the original root cause. In `try-with-resources`, if the `try` block throws `E1` and the implicit `close()` throws `E2`, Java preserves `E1` as the primary exception and attaches `E2` to it as a suppressed exception accessible via `e.getSuppressed()`.",
  },
  {
    id: "java-60",
    topic: "Exception Handling",
    difficulty: "easy",
    askedAt: ["Systematix", "TCS Indore", "Yash Technologies"],
    q: "How do you design a Custom Exception in Java, and when should it extend `RuntimeException` vs `Exception`?",
    a: "Extend `Exception` for recoverable checked conditions callers must explicitly handle; extend `RuntimeException` for domain/business errors or programming bugs (standard in Spring Boot REST APIs so `@Transactional` rolls back automatically and `@ControllerAdvice` maps them to HTTP status codes). Always provide constructors accepting `(String message)` and `(String message, Throwable cause)` so stack traces aren't lost.",
    code: `public class OrderNotFoundException extends RuntimeException {
    private final String orderId;
    public OrderNotFoundException(String orderId) {
        super("Order not found: " + orderId);
        this.orderId = orderId;
    }
    public String getOrderId() { return orderId; }
}`,
    lang: "java",
  },
  {
    id: "java-61",
    topic: "Exception Handling",
    difficulty: "easy",
    askedAt: ["TCS Indore", "Infosys Indore", "Systematix"],
    q: "What is the difference between `Error` and `Exception` in Java's `Throwable` hierarchy?",
    a: "Both extend `java.lang.Throwable`. `Error` represents serious JVM-level failures (`OutOfMemoryError`, `StackOverflowError`, `NoClassDefFoundError`) that applications should normally not try to catch or recover from. `Exception` represents application-level conditions—split into Checked Exceptions (`IOException`, `SQLException`) and Unchecked `RuntimeException`s (`NullPointerException`, `IllegalArgumentException`).",
  },
  {
    id: "java-62",
    topic: "Streams & Functional",
    difficulty: "medium",
    askedAt: ["InfoBeans", "Impetus", "Yash Technologies"],
    q: "What happens if `Collectors.toMap()` encounters duplicate keys, and how does `partitioningBy()` differ from `groupingBy()`?",
    a: "By default, `Collectors.toMap(keyMapper, valMapper)` throws `IllegalStateException: Duplicate key` on collisions. You must supply a 3rd merge-function argument like `(oldVal, newVal) -> newVal`. `groupingBy()` groups elements into `Map<K, List<T>>` for any classifier key, whereas `partitioningBy()` takes a `Predicate` and always returns a `Map<Boolean, List<T>>` with both `true` and `false` keys present.",
    code: `Map<String, Integer> latestPrice = items.stream()
    .collect(Collectors.toMap(Item::sku, Item::price, (oldV, newV) -> newV));

Map<Boolean, List<Integer>> evenOdd = List.of(1, 2, 3, 4).stream()
    .collect(Collectors.partitioningBy(n -> n % 2 == 0));`,
    lang: "java",
    tip: "Interviewers love testing the 3-argument `Collectors.toMap()` overload during live Streams coding rounds.",
  },
  {
    id: "java-63",
    topic: "Streams & Functional",
    difficulty: "medium",
    askedAt: ["Impetus", "InfoBeans"],
    q: "Why must local variables captured inside a Java Lambda expression be `final` or effectively final?",
    a: "Local variables live on the thread's stack frame and disappear once the enclosing method returns, while a lambda may execute later or on another thread. Java captures local variables by **copying their value** into the lambda object. Disallowing reassignment prevents confusing bugs where mutating a local copy wouldn't sync back (or vice versa) and avoids hidden data races. Instance/static fields live on the heap and can be mutated, though synchronization is still required.",
  },

  // ==================== CONCURRENCY & MEMORY/GC (java-64 .. java-78) ====================
  {
    id: "java-64",
    topic: "Concurrency & Multithreading",
    difficulty: "easy",
    askedAt: ["TCS Indore", "Infosys Indore", "Yash Technologies"],
    q: "Explain the 6 Thread Lifecycle states in Java (`Thread.State`).",
    a: "1) `NEW`: created (`new Thread()`) but `start()` not yet called. 2) `RUNNABLE`: executing or ready in the OS scheduler queue. 3) `BLOCKED`: waiting to acquire a monitor lock (`synchronized`). 4) `WAITING`: waiting indefinitely for another thread's signal (`wait()`, `join()`, `LockSupport.park()`). 5) `TIMED_WAITING`: waiting with a timeout (`sleep(ms)`, `wait(ms)`). 6) `TERMINATED`: `run()` finished or exited via uncaught exception.",
  },
  {
    id: "java-65",
    topic: "Concurrency & Multithreading",
    difficulty: "medium",
    askedAt: ["InfoBeans", "Yash Technologies", "Systematix"],
    q: "Compare `Runnable` vs `Callable` and `Future` in Java.",
    a: "`Runnable.run()` returns `void` and cannot throw checked exceptions. `Callable<V>.call()` returns a typed result `V` and can throw checked exceptions. Submitting a `Callable` to an `ExecutorService` returns a `Future<V>`, which lets you check `isDone()`, `cancel()`, or block for the result with `get()` (preferably with a timeout `get(5, TimeUnit.SECONDS)`).",
    code: `ExecutorService pool = Executors.newFixedThreadPool(2);
Callable<Integer> task = () -> 42;
Future<Integer> future = pool.submit(task);
int result = future.get(3, TimeUnit.SECONDS);
pool.shutdown();`,
    lang: "java",
  },
  {
    id: "java-66",
    topic: "Concurrency & Multithreading",
    difficulty: "medium",
    askedAt: ["Impetus", "InfoBeans", "Yash Technologies"],
    q: "How does `CompletableFuture` improve over `Future`, and what is the difference between `thenApply()` and `thenCompose()`?",
    a: "Unlike `Future.get()` which blocks, `CompletableFuture` lets you compose non-blocking async pipelines, combine multiple futures (`allOf`, `anyOf`), and handle errors (`exceptionally`, `handle`). `thenApply()` is like `Stream.map()` for synchronous transformations (`T -> U`), while `thenCompose()` is like `Stream.flatMap()` for chaining another async call (`T -> CompletableFuture<U>`) without nesting.",
    code: `CompletableFuture<String> pipeline = CompletableFuture
    .supplyAsync(() -> fetchUserId())
    .thenCompose(id -> fetchProfileAsync(id)) // flattens nested CF
    .thenApply(Profile::displayName)
    .exceptionally(ex -> "Guest");`,
    lang: "java",
    tip: "Always pass a custom `Executor` to `supplyAsync(fn, executor)` for I/O work so you don't starve `ForkJoinPool.commonPool()`.",
  },
  {
    id: "java-67",
    topic: "Concurrency & Multithreading",
    difficulty: "medium",
    askedAt: ["Impetus", "InfoBeans", "Infosys Indore"],
    q: "When would you choose `ReentrantLock` over `synchronized`?",
    a: "Both provide reentrant mutual exclusion, but `ReentrantLock` adds: 1) Timed/non-blocking acquisition via `tryLock(timeout)` to avoid deadlocks. 2) `lockInterruptibly()` so waiting threads can respond to interrupts. 3) Optional fairness (`new ReentrantLock(true)`) to prevent starvation. 4) Multiple `Condition` wait-sets instead of a single `wait()/notifyAll()`. Downside: you must always call `unlock()` inside a `finally` block.",
    code: `ReentrantLock lock = new ReentrantLock();
if (lock.tryLock(500, TimeUnit.MILLISECONDS)) {
    try {
        // critical section
    } finally {
        lock.unlock();
    }
}`,
    lang: "java",
  },
  {
    id: "java-68",
    topic: "Concurrency & Multithreading",
    difficulty: "medium",
    askedAt: ["Impetus", "Yash Technologies"],
    q: "How does `ReadWriteLock` (`ReentrantReadWriteLock`) work, and what does `StampedLock` add?",
    a: "`ReadWriteLock` separates locks into a shared read lock (multiple threads can read simultaneously) and an exclusive write lock (blocks all readers and writers)—great for read-heavy caches. Java 8's `StampedLock` goes further with **optimistic reading** (`tryOptimisticRead()` + `validate(stamp)`), allowing readers to read without even acquiring a lock unless a concurrent write occurred.",
  },
  {
    id: "java-69",
    topic: "Concurrency & Multithreading",
    difficulty: "medium",
    askedAt: ["Impetus", "InfoBeans", "Yash Technologies"],
    q: "Compare `CountDownLatch`, `CyclicBarrier`, and `Semaphore`.",
    a: "`CountDownLatch` makes one or more threads wait until a counter reaches zero (`countDown()`)—it is one-shot and cannot be reset (e.g., waiting for 3 microservices to initialize). `CyclicBarrier` makes `N` peer threads wait at a common rendezvous point until all arrive, then resets automatically for repeated phases. `Semaphore` controls access to a pool of `N` permits (`acquire()`/`release()`), ideal for rate-limiting or connection pools.",
    tip: "One-liner to remember: Latch = wait for events (one-time), Barrier = wait for threads (reusable), Semaphore = cap concurrent permits.",
  },
  {
    id: "java-70",
    topic: "Concurrency & Multithreading",
    difficulty: "hard",
    askedAt: ["Impetus", "InfoBeans", "Yash Technologies"],
    q: "How does `ThreadLocal` work internally, and why can it cause memory leaks in thread pools (like Tomcat/Spring Boot)?",
    a: "Each `Thread` holds a `ThreadLocalMap` whose keys are `WeakReference<ThreadLocal<?>>` and whose values are **strong references**. In a servlet container, worker threads are pooled and live forever. If a request stores user/tenant context in a `ThreadLocal` and forgets to call `remove()`, the value stays strongly reachable in the pooled thread—causing both a memory leak and cross-request data bleed to the next user!",
    code: `private static final ThreadLocal<String> TENANT = new ThreadLocal<>();
public void handle(String tenantId) {
    try {
        TENANT.set(tenantId);
        // process request
    } finally {
        TENANT.remove(); // MANDATORY in thread pools
    }
}`,
    lang: "java",
    tip: "Mention Java 21+ `ScopedValue` (preview/finalizing) as the modern, leak-safe replacement for `ThreadLocal` with Virtual Threads.",
  },
  {
    id: "java-71",
    topic: "Concurrency & Multithreading",
    difficulty: "hard",
    askedAt: ["Impetus", "InfoBeans", "Infosys Indore"],
    q: "How do you detect and prevent Deadlocks in a production Java application?",
    a: "Deadlock requires all 4 Coffman conditions: mutual exclusion, hold-and-wait, no preemption, and circular wait. Prevention: enforce a **global lock ordering** (always acquire Lock A before Lock B, e.g., sorted by account ID), use `ReentrantLock.tryLock(timeout)` with backoff, or minimize lock scope. Detection in production: capture a thread dump via `jstack <pid>` / `jcmd <pid> Thread.print` (JVM explicitly prints `Found one Java-level deadlock`) or query `ManagementFactory.getThreadMXBean().findDeadlockedThreads()`.",
    tip: "Giving the exact `jstack <pid>` command and lock-ordering by ID example shows real production debugging experience.",
  },
  {
    id: "java-72",
    topic: "Concurrency & Multithreading",
    difficulty: "hard",
    askedAt: ["Impetus", "InfoBeans"],
    q: "How does `AtomicInteger` achieve lock-free thread safety using CAS, and what is the ABA problem?",
    a: "`AtomicInteger` uses a `volatile` value plus CPU-level Compare-And-Swap (`CAS`) instructions (`VarHandle`/`Unsafe`): it reads the current value, computes the next value, and atomically swaps only if memory still equals the expected value—retrying in a spin loop on contention without OS thread blocking. The ABA problem occurs when a value changes `A -> B -> A` between a thread's read and CAS, fooling CAS into thinking nothing changed; solve it with `AtomicStampedReference` which pairs the value with a monotonically increasing version stamp.",
    code: `AtomicInteger counter = new AtomicInteger(0);
// Lock-free atomic update using CAS loop internally
counter.updateAndGet(v -> v + 1);`,
    lang: "java",
  },
  {
    id: "java-73",
    topic: "JVM & Garbage Collection",
    difficulty: "hard",
    askedAt: ["Impetus", "InfoBeans", "Yash Technologies"],
    q: "Compare G1GC, ZGC (Generational ZGC in Java 21), and Shenandoah GC.",
    a: "**G1GC** (default since Java 9) divides the heap into regions and aims for balanced throughput with predictable pause targets (`-XX:MaxGCPauseMillis`, typically tens of ms). **ZGC** (Generational ZGC in Java 21 via `-XX:+UseZGC -XX:+ZGenerational`) uses colored pointers and load barriers to achieve **sub-millisecond pauses (<1 ms)** even on multi-terabyte heaps. **Shenandoah** (OpenJDK/Red Hat) also achieves ultra-low concurrent pauses via Brooks forwarding pointers. Use G1 for general balanced workloads and Generational ZGC for latency-critical microservices.",
    tip: "Mentioning Generational ZGC in Java 21 immediately signals up-to-date 2026 Java knowledge.",
  },
  {
    id: "java-74",
    topic: "JVM & Garbage Collection",
    difficulty: "hard",
    askedAt: ["Impetus", "Infosys Indore"],
    q: "Explain Strong, Soft, Weak, and Phantom references in Java.",
    a: "**Strong** (default `Object o = new Object()`): never GC'd while reachable. **SoftReference**: GC'd only when the JVM is close to `OutOfMemoryError`—useful for memory-sensitive caches. **WeakReference**: GC'd at the very next GC cycle once no strong references exist (used in `WeakHashMap` and `ThreadLocalMap`). **PhantomReference**: `get()` always returns `null`; enqueued into a `ReferenceQueue` right before memory reclamation to trigger off-heap cleanup (modern replacement for `finalize()`, alongside `java.lang.ref.Cleaner`).",
  },
  {
    id: "java-75",
    topic: "JVM & Garbage Collection",
    difficulty: "hard",
    askedAt: ["Impetus", "InfoBeans", "Yash Technologies"],
    q: "What are the most common causes of Memory Leaks in Java, and how do you analyze a Heap Dump?",
    a: "Common causes: unbounded `static` collections/caches, forgotten `ThreadLocal.remove()`, unclosed streams/JDBC connections, listeners/callbacks never deregistered, and custom objects in `HashMap` without `equals()`/`hashCode()`. To diagnose: enable `-XX:+HeapDumpOnOutOfMemoryError` or trigger `jmap -dump:live,format=b,file=heap.hprof <pid>`, then inspect **Dominator Tree** and **GC Roots** in Eclipse MAT or VisualVM to find which object retains the largest retained heap.",
    tip: "Distinguish Shallow Heap (object's own size) vs Retained Heap (total memory freed if this object were GC'd).",
  },
  {
    id: "java-76",
    topic: "Concurrency & Multithreading",
    difficulty: "hard",
    askedAt: ["Impetus", "InfoBeans"],
    q: "What is the `happens-before` guarantee in the Java Memory Model (JMM), and why does it matter?",
    a: "Modern CPUs and JIT compilers reorder instructions and cache values in CPU registers/L1 caches. Without JMM guarantees, Thread B may never see writes made by Thread A (or see them out of order). A `happens-before` edge guarantees memory visibility and ordering: a write to a `volatile` variable happens-before any subsequent read of that variable; releasing a monitor lock (`synchronized`) happens-before acquiring the same lock; and `Thread.start()` happens-before actions in the started thread.",
  },
  {
    id: "java-77",
    topic: "Concurrency & Multithreading",
    difficulty: "hard",
    askedAt: ["Impetus", "InfoBeans", "Yash Technologies"],
    q: "Explain `ThreadPoolExecutor` core parameters and why `Executors.newFixedThreadPool()` can cause `OutOfMemoryError`.",
    a: "`ThreadPoolExecutor` takes `corePoolSize`, `maximumPoolSize`, `keepAliveTime`, a `BlockingQueue workQueue`, and a `RejectedExecutionHandler` (`AbortPolicy`, `CallerRunsPolicy`, etc.). `Executors.newFixedThreadPool()` uses an **unbounded `LinkedBlockingQueue` (`Integer.MAX_VALUE`)**—so if tasks arrive faster than workers finish, the queue grows indefinitely until the JVM crashes with OOM. Similarly, `newCachedThreadPool()` can spawn unbounded threads. In production, always configure `ThreadPoolExecutor` with a bounded queue and `CallerRunsPolicy` for backpressure.",
    tip: "Bonus point: `maximumPoolSize` threads are only created AFTER the bounded `workQueue` is completely full!",
  },
  {
    id: "java-78",
    topic: "Concurrency & Multithreading",
    difficulty: "medium",
    askedAt: ["Impetus", "Infosys Indore"],
    q: "How does `ForkJoinPool` use the Work-Stealing algorithm?",
    a: "`ForkJoinPool` is designed for recursive divide-and-conquer tasks (`RecursiveTask`/`RecursiveAction`) and powers Java parallel streams. Each worker thread maintains its own double-ended queue (deque): it pushes and pops its own subtasks from the head (LIFO for cache locality). When a worker runs out of tasks, it **steals** a task from the tail (FIFO) of another busy worker's deque, maximizing CPU utilization with minimal contention.",
  },

  // ==================== ADVANCED JAVA, DESIGN PATTERNS & LIVE CODING (java-79 .. java-100) ====================
  {
    id: "java-79",
    topic: "JDBC & Persistence",
    difficulty: "medium",
    askedAt: ["InfoBeans", "Yash Technologies", "Systematix"],
    q: "How does JDBC Connection Pooling work, and why is HikariCP the default in Spring Boot?",
    a: "Opening a raw TCP + DB auth connection on every request is expensive (tens of milliseconds). A connection pool maintains a warm pool of reusable JDBC connections: `dataSource.getConnection()` borrows a connection, and `conn.close()` returns it to the pool instead of closing the socket. HikariCP is Spring Boot's default because it is ultra-lightweight, uses lock-free `ConcurrentBag` and bytecode-level optimizations, and has aggressive leak detection (`leakDetectionThreshold`).",
    tip: "Mention sizing formula from HikariCP docs: `connections = (core_count * 2) + effective_spindle_count` — huge pools actually hurt DB throughput due to context switching.",
  },
  {
    id: "java-80",
    topic: "Hibernate & JPA",
    difficulty: "medium",
    askedAt: ["InfoBeans", "Impetus", "Yash Technologies"],
    q: "What is the difference between Hibernate First-Level Cache and Second-Level Cache?",
    a: "First-Level Cache (L1) is mandatory, enabled by default, and scoped to a single `Session`/`EntityManager` (transaction): fetching the same entity ID twice in one session hits L1 instead of issuing a second SQL query. Second-Level Cache (L2) is optional, scoped to the `SessionFactory` (shared across all sessions/requests), and backed by providers like Ehcache, Hazelcast, or Redis—ideal for read-mostly reference data like countries or product catalogs.",
  },
  {
    id: "java-81",
    topic: "Hibernate & JPA",
    difficulty: "medium",
    askedAt: ["InfoBeans", "Yash Technologies", "Infosys Indore"],
    q: "Explain the 4 JPA/Hibernate Entity Lifecycle states: Transient, Persistent, Detached, and Removed.",
    a: "1) **Transient**: newly instantiated (`new Order()`), not associated with any `EntityManager` or DB row. 2) **Persistent (Managed)**: saved or loaded inside an active persistence context; Hibernate automatically tracks field changes (dirty checking) and flushes SQL `UPDATE` on commit. 3) **Detached**: once the `EntityManager`/transaction closes, the entity is no longer tracked; call `merge()` to reattach. 4) **Removed**: scheduled for `DELETE` on flush via `remove()`.",
    tip: "Clarify that calling `save()` inside `@Transactional` on an already-managed entity is redundant because dirty checking flushes changes automatically.",
  },
  {
    id: "java-82",
    topic: "Hibernate & JPA",
    difficulty: "hard",
    askedAt: ["Impetus", "InfoBeans", "Yash Technologies"],
    q: "Compare Optimistic Locking (`@Version`) vs Pessimistic Locking in JPA/Hibernate.",
    a: "**Optimistic locking** assumes conflicts are rare and acquires no DB lock during reads. A `@Version` column is checked during `UPDATE ... WHERE id=? AND version=?`; if another transaction modified the row first, Hibernate throws `OptimisticLockException` so the caller can retry. **Pessimistic locking** (`@Lock(LockModeType.PESSIMISTIC_WRITE)`) executes `SELECT ... FOR UPDATE`, holding a DB row lock until commit—use it for high-contention inventory or wallet balance updates.",
    code: `@Entity
public class Wallet {
    @Id private Long id;
    private BigDecimal balance;
    @Version private Long version; // optimistic lock column
}`,
    lang: "java",
    tip: "Always pair optimistic locking with a retry mechanism (e.g., Spring Retry `@Retryable(OptimisticLockingFailureException.class)`).",
  },
  {
    id: "java-83",
    topic: "Advanced Java",
    difficulty: "medium",
    askedAt: ["Impetus", "InfoBeans", "Systematix"],
    q: "How does the Reflection API work with Custom Annotations in Java?",
    a: "Custom annotations are declared with `@interface` and meta-annotations like `@Retention(RetentionPolicy.RUNTIME)` (required to read them via reflection) and `@Target(ElementType.METHOD)`. Frameworks like Spring, Hibernate, and Jackson use Reflection (`Class.getDeclaredMethods()`, `isAnnotationPresent()`) at startup or runtime to scan annotations, inject dependencies, and generate proxies.",
    code: `@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.METHOD)
public @interface AuditLog {
    String action() default "EXECUTE";
}

// Inspecting via Reflection:
for (Method m : Service.class.getDeclaredMethods()) {
    if (m.isAnnotationPresent(AuditLog.class)) {
        System.out.println(m.getAnnotation(AuditLog.class).action());
    }
}`,
    lang: "java",
  },
  {
    id: "java-84",
    topic: "Advanced Java",
    difficulty: "medium",
    askedAt: ["InfoBeans", "TCS Indore", "Infosys Indore"],
    q: "Explain Java Serialization, `transient`, and `serialVersionUID`. Why is native Java Serialization discouraged today?",
    a: "Implementing `Serializable` lets `ObjectOutputStream` convert an object graph into a byte stream. Marking a field `transient` excludes it from serialization (e.g., passwords or cached values); `static` fields are also never serialized. `serialVersionUID` is a version hash—declaring it explicitly prevents `InvalidClassException` when a class evolves slightly. Native Java serialization is discouraged in modern systems due to severe deserialization RCE security vulnerabilities, brittle versioning, and poor performance—prefer JSON (Jackson), Protobuf, or Avro.",
  },
  {
    id: "java-85",
    topic: "Design Patterns",
    difficulty: "medium",
    askedAt: ["InfoBeans", "Impetus", "Yash Technologies"],
    q: "What are the best ways to implement a Thread-Safe Singleton in Java?",
    a: "1) **Enum Singleton** (`enum Config { INSTANCE; }`): Joshua Bloch's top recommendation—inherently thread-safe, reflection-proof, and serialization-safe. 2) **Bill Pugh Initialization-on-Demand Holder**: uses a static inner class loaded lazily and thread-safely by the JVM. 3) **Double-Checked Locking (DCL)**: requires `volatile` on the instance field to prevent half-initialized object visibility due to instruction reordering.",
    code: `// Double-Checked Locking with volatile
public class AppConfig {
    private static volatile AppConfig instance;
    private AppConfig() {}
    public static AppConfig getInstance() {
        if (instance == null) {
            synchronized (AppConfig.class) {
                if (instance == null) instance = new AppConfig();
            }
        }
        return instance;
    }
}`,
    lang: "java",
    tip: "If asked why `volatile` is mandatory in DCL: without it, JIT reordering can publish the reference before the constructor finishes.",
  },
  {
    id: "java-86",
    topic: "Design Patterns",
    difficulty: "easy",
    askedAt: ["InfoBeans", "Systematix", "Yash Technologies"],
    q: "When should you use the Builder Design Pattern in Java?",
    a: "Use the Builder pattern when an object has many optional parameters, avoiding telescoping constructors (`new User(a, b, null, null, true)`) while keeping the final object immutable. It makes construction readable, validates invariants in `build()`, and is widely used via Lombok's `@Builder` or JDK's `HttpRequest.newBuilder()`.",
    code: `public class ReportRequest {
    private final String title;
    private final boolean includeCharts;
    private ReportRequest(Builder b) { this.title = b.title; this.includeCharts = b.includeCharts; }
    public static class Builder {
        private final String title;
        private boolean includeCharts;
        public Builder(String title) { this.title = title; }
        public Builder includeCharts(boolean v) { this.includeCharts = v; return this; }
        public ReportRequest build() { return new ReportRequest(this); }
    }
}`,
    lang: "java",
  },
  {
    id: "java-87",
    topic: "Design Patterns",
    difficulty: "easy",
    askedAt: ["TCS Indore", "InfoBeans", "Systematix"],
    q: "What is the difference between Factory Method and Abstract Factory Design Patterns?",
    a: "**Factory Method** defines a single method (often overridden by subclasses or parameterized) to create one product interface without exposing concrete classes (e.g., `NotificationFactory.create(\"SMS\")`). **Abstract Factory** is a factory of factories that produces a cohesive family of related products that must work together (e.g., `CloudStorageFactory` creating matching `BlobStore` + `QueueClient` for AWS vs GCP).",
  },
  {
    id: "java-88",
    topic: "Design Patterns",
    difficulty: "medium",
    askedAt: ["InfoBeans", "Impetus", "Yash Technologies"],
    q: "How do you implement the Strategy Pattern cleanly in modern Java/Spring to eliminate `if-else` chains?",
    a: "Define a functional interface for the interchangeable algorithm and register implementations in a `Map<String, Strategy>` (Spring automatically injects `Map<String, PaymentStrategy>` keyed by bean names!). This satisfies the Open/Closed Principle—adding a new payment method requires adding a new class without touching existing dispatch logic.",
    code: `@FunctionalInterface
interface DiscountStrategy {
    double apply(double price);
}
Map<String, DiscountStrategy> strategies = Map.of(
    "FESTIVE", p -> p * 0.80,
    "VIP",     p -> p * 0.85
);
double finalPrice = strategies.getOrDefault(tier, p -> p).apply(1000.0);`,
    lang: "java",
  },
  {
    id: "java-89",
    topic: "Design Patterns",
    difficulty: "medium",
    askedAt: ["InfoBeans", "Impetus", "Infosys Indore"],
    q: "Explain the Observer Pattern and Proxy Pattern with real-world Java/Spring examples.",
    a: "**Observer Pattern** decouples a subject from dependent listeners so state changes automatically notify subscribers (e.g., Spring's `ApplicationEventPublisher` + `@EventListener`, or reactive `Flow`/`Flux`). **Proxy Pattern** wraps a target object behind a surrogate to add cross-cutting behavior like lazy loading, caching, security, or transaction management (e.g., Spring AOP `@Transactional` and Hibernate lazy proxies).",
    tip: "Connecting design patterns directly to Spring Boot internals scores huge points in Indore product-company interviews.",
  },
  {
    id: "java-90",
    topic: "Advanced Java",
    difficulty: "hard",
    askedAt: ["Impetus", "InfoBeans", "Yash Technologies"],
    q: "What is the difference between JDK Dynamic Proxy and CGLIB Proxy in Spring, and what is the self-invocation pitfall?",
    a: "**JDK Dynamic Proxy** (`java.lang.reflect.Proxy`) creates a runtime proxy implementing the target's interfaces. **CGLIB** generates a bytecode subclass of the target class (default in Spring Boot 2+), so it works without interfaces—but cannot proxy `final` classes or `final` methods. **Self-invocation pitfall**: if method `A()` calls `this.B()` inside the same bean, the call bypasses the proxy, so `@Transactional`, `@Cacheable`, or `@Async` on `B()` silently fails to trigger!",
    tip: "Fix self-invocation by extracting `B()` into a separate Spring service bean (cleanest) rather than self-injecting.",
  },
  {
    id: "java-91",
    topic: "Advanced Java",
    difficulty: "hard",
    askedAt: ["Impetus", "InfoBeans"],
    q: "How do you guarantee reliable DB + Kafka/RabbitMQ event publishing in a Java microservice (Transactional Outbox Pattern)?",
    a: "Directly saving to PostgreSQL and then calling `kafkaTemplate.send()` is a dual-write bug: if Kafka is down or the pod crashes between the two, state diverges. With the **Transactional Outbox Pattern**, you insert both the business entity and an `outbox_events` row in the **same local ACID DB transaction**. A background relay (or Debezium CDC) polls/streams `outbox_events` and publishes to Kafka with at-least-once delivery, while consumers handle duplicates using an **idempotency key**.",
    tip: "Mentioning Debezium CDC + idempotent consumers shows senior-level distributed systems maturity.",
  },
  {
    id: "java-92",
    topic: "Live Coding",
    difficulty: "medium",
    askedAt: ["InfoBeans", "TCS Indore", "Systematix"],
    q: "Live Coding: Reverse the order of words in a string while trimming extra leading, trailing, and multiple internal spaces.",
    a: "Trim the string, split on `\\s+` (one or more whitespace characters), and iterate backwards appending with a `StringBuilder` in O(n) time and O(n) space.",
    code: `public static String reverseWords(String s) {
    String[] words = s.trim().split("\\\\s+");
    StringBuilder sb = new StringBuilder();
    for (int i = words.length - 1; i >= 0; i--) {
        sb.append(words[i]);
        if (i > 0) sb.append(' ');
    }
    return sb.toString();
}
// reverseWords("  Java   is  awesome ") -> "awesome is Java"`,
    lang: "java",
  },
  {
    id: "java-93",
    topic: "Live Coding",
    difficulty: "easy",
    askedAt: ["InfoBeans", "Impetus", "Yash Technologies"],
    q: "Live Coding: Build a character frequency map and find the first non-repeating character in a string using Java Streams.",
    a: "Use `LinkedHashMap::new` inside `Collectors.groupingBy` to preserve insertion order while counting occurrences, then stream the entry set and pick the first entry with count `1`.",
    code: `public static Character firstNonRepeating(String s) {
    return s.chars()
        .mapToObj(c -> (char) c)
        .collect(Collectors.groupingBy(
            Function.identity(), LinkedHashMap::new, Collectors.counting()))
        .entrySet().stream()
        .filter(e -> e.getValue() == 1)
        .map(Map.Entry::getKey)
        .findFirst()
        .orElse(null);
}`,
    lang: "java",
    tip: "Emphasize `LinkedHashMap::new` — a regular `HashMap` loses character order and will fail this interview question!",
  },
  {
    id: "java-94",
    topic: "Live Coding",
    difficulty: "easy",
    askedAt: ["TCS Indore", "Infosys Indore", "Systematix"],
    q: "Live Coding: Find the second highest distinct number in an integer array in a single O(n) pass (without sorting).",
    a: "Track `first` and `second` initialized to `Integer.MIN_VALUE` (or `null` via `Integer` to handle `MIN_VALUE` edge cases). Update both in one pass while skipping duplicates of `first`.",
    code: `public static Integer secondHighest(int[] nums) {
    Integer first = null, second = null;
    for (int n : nums) {
        if (first == null || n > first) {
            second = first;
            first = n;
        } else if (n != first && (second == null || n > second)) {
            second = n;
        }
    }
    return second; // null if fewer than 2 distinct elements
}`,
    lang: "java",
  },
  {
    id: "java-95",
    topic: "Live Coding",
    difficulty: "easy",
    askedAt: ["TCS Indore", "Systematix", "InfoBeans"],
    q: "Live Coding: Write an O(n) two-pointer Palindrome check (ignoring non-alphanumeric chars and case) and an O(n) Anagram check.",
    a: "Two pointers (`l`, `r`) check palindromes in O(n) time and O(1) extra space without allocating a reversed string. For lowercase ASCII anagrams, a fixed `int[26]` frequency array runs in O(n) time and O(1) space.",
    code: `static boolean isPalindrome(String s) {
    int l = 0, r = s.length() - 1;
    while (l < r) {
        while (l < r && !Character.isLetterOrDigit(s.charAt(l))) l++;
        while (l < r && !Character.isLetterOrDigit(s.charAt(r))) r--;
        if (Character.toLowerCase(s.charAt(l++)) != Character.toLowerCase(s.charAt(r--)))
            return false;
    }
    return true;
}`,
    lang: "java",
  },
  {
    id: "java-96",
    topic: "Live Coding",
    difficulty: "hard",
    askedAt: ["Impetus", "InfoBeans", "Yash Technologies"],
    q: "Live Coding: Implement a thread-safe Producer-Consumer pattern in Java.",
    a: "In production Java, prefer `ArrayBlockingQueue` (bounded, lock + condition handled internally: `put()` blocks when full, `take()` blocks when empty). If asked to write it with raw `wait()`/`notifyAll()`, always guard `wait()` inside a `while` loop (never `if`) to protect against spurious wakeups.",
    code: `BlockingQueue<Integer> queue = new ArrayBlockingQueue<>(10);
Runnable producer = () -> {
    try {
        for (int i = 1; i <= 20; i++) queue.put(i); // blocks if full
    } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
};
Runnable consumer = () -> {
    try {
        while (true) System.out.println("Consumed: " + queue.take()); // blocks if empty
    } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
};`,
    lang: "java",
    tip: "Always call `Thread.currentThread().interrupt()` inside `catch (InterruptedException)` to restore the interrupt flag.",
  },
  {
    id: "java-97",
    topic: "Live Coding",
    difficulty: "hard",
    askedAt: ["Impetus", "InfoBeans"],
    q: "Live Coding: Implement a custom O(1) LRU Cache from scratch (without `LinkedHashMap`).",
    a: "Combine a `HashMap<Integer, Node>` for O(1) key lookup with a custom doubly linked list (using dummy `head` and `tail` sentinel nodes to avoid null checks) for O(1) move-to-front and tail eviction.",
    code: `class CustomLruCache {
    static class Node { int k, v; Node prev, next; Node(int k, int v) { this.k = k; this.v = v; } }
    private final int cap;
    private final Map<Integer, Node> map = new HashMap<>();
    private final Node head = new Node(0, 0), tail = new Node(0, 0);

    CustomLruCache(int cap) { this.cap = cap; head.next = tail; tail.prev = head; }

    public int get(int key) {
        Node n = map.get(key);
        if (n == null) return -1;
        remove(n); insertFront(n);
        return n.v;
    }
    public void put(int key, int val) {
        if (map.containsKey(key)) remove(map.get(key));
        Node n = new Node(key, val);
        insertFront(n); map.put(key, n);
        if (map.size() > cap) { Node lru = tail.prev; remove(lru); map.remove(lru.k); }
    }
    private void remove(Node n) { n.prev.next = n.next; n.next.prev = n.prev; }
    private void insertFront(Node n) { n.next = head.next; n.prev = head; head.next.prev = n; head.next = n; }
}`,
    lang: "java",
  },
  {
    id: "java-98",
    topic: "Live Coding",
    difficulty: "medium",
    askedAt: ["InfoBeans", "Yash Technologies", "Systematix"],
    q: "Live Coding: Find all duplicate elements in a `List<Integer>` in O(n) using Java Streams.",
    a: "Leverage `Set.add()`, which returns `false` if the element was already seen—giving a concise O(n) single-pass Streams solution. Collect into a `Set` so elements appearing 3+ times are reported only once.",
    code: `List<Integer> nums = List.of(4, 2, 7, 2, 9, 4, 4, 1);
Set<Integer> seen = new HashSet<>();
Set<Integer> duplicates = nums.stream()
    .filter(n -> !seen.add(n))
    .collect(Collectors.toSet()); // [2, 4]`,
    lang: "java",
  },
  {
    id: "java-99",
    topic: "Live Coding",
    difficulty: "hard",
    askedAt: ["Impetus", "InfoBeans", "Infosys Indore"],
    q: "Live Coding: Print Odd and Even numbers from 1 to N sequentially using two threads.",
    a: "Share a single monitor lock and counter between the two threads. Each thread loops while `count <= max`, calls `wait()` inside a `while` loop when it's not its turn, prints and increments when it is, and calls `notifyAll()` to wake the other thread.",
    code: `class OddEvenPrinter {
    private int num = 1;
    private final int max;
    OddEvenPrinter(int max) { this.max = max; }

    public synchronized void print(boolean isEvenTurn) {
        while (num <= max) {
            while (num <= max && (num % 2 == 0) != isEvenTurn) {
                try { wait(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); return; }
            }
            if (num <= max) {
                System.out.println(Thread.currentThread().getName() + ": " + num++);
                notifyAll();
            }
        }
    }
}`,
    lang: "java",
  },
  {
    id: "java-100",
    topic: "Live Coding",
    difficulty: "hard",
    askedAt: ["Impetus", "InfoBeans", "Yash Technologies"],
    q: "Live Coding: Group Anagrams together from an array of strings cleanly in Java.",
    a: "For each word, compute a canonical key (either sorted characters in O(k log k) or a 26-char count signature in O(k)) and group words into a `Map<String, List<String>>` using `computeIfAbsent()`.",
    code: `public static List<List<String>> groupAnagrams(String[] words) {
    Map<String, List<String>> groups = new HashMap<>();
    for (String w : words) {
        char[] arr = w.toCharArray();
        Arrays.sort(arr);
        String key = new String(arr);
        groups.computeIfAbsent(key, k -> new ArrayList<>()).add(w);
    }
    return new ArrayList<>(groups.values());
}`,
    lang: "java",
    tip: "Mention `computeIfAbsent()` — it's cleaner than `containsKey` + `put` and shows idiomatic Java 8+ fluency.",
  },
];
