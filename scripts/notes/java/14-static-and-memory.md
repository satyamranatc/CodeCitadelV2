# static, Stack and Heap
> What belongs to the class and not to one object, constants and helper methods, why main is static, and a clear picture of where everything lives in memory.
part: Thinking in objects
---
In a classroom every student has their own notebook. But there's only *one* blackboard. If the teacher wipes it, it's wiped for everybody. In a class, normal fields are the notebooks. `static` is the blackboard.

## One for all
```run
class Student {
    static String institute = "The Prime Step";
    static int count = 0;

    String name;

    Student(String name) {
        this.name = name;
        count++;
    }
}

Student a = new Student("Asha");
Student b = new Student("Ravi");

System.out.println(a.name + " and " + b.name);
System.out.println(Student.institute + ", " + Student.count + " students");
```

`name` exists once for every student. `count` exists **once for the class**, no matter whether there are two students or none at all. So you ask the class for it, not an object: `Student.count`.

@art compare
{"left":{"title":"Normal field","sub":"The notebook","points":["Each object has its own","Needs an object: a.name","Name, marks, balance"]},"right":{"title":"static field","sub":"The blackboard","points":["One for the whole class","Is there without any object: Student.count","Counters and constants"]}}
Ask yourself: if I change it for one, should it change for all? Then it's static.
@end

## Constants
```run
class Fees {
    static final double GST = 0.18;
    static final int MONTHLY = 1500;
}

System.out.println(Fees.MONTHLY * (1 + Fees.GST));
System.out.println(Math.PI);
System.out.println(Integer.MAX_VALUE);
```

`static final`: one for all, and never changed. In capitals with underscores. This is the best use of static, and `Math.PI` is made just like that.

## static methods: help without an object
```run
class Money {
    static String rupees(double amount) {
        return String.format("₹%,.2f", amount);
    }
}

System.out.println(Money.rupees(125000));
System.out.println(Math.max(3, 9));
```

What goes in decides what comes out, and no object is needed. `Math.max`, `Integer.parseInt` and `Arrays.sort` are all of this kind. You never wrote `new Math()`, did you?

But a static method has no `this`. So whose name should this be?

```run fails
class Student {
    String name = "Asha";

    static void hello() {
        System.out.println("I am " + name);
    }
}

Student.hello();
```

You ask the blackboard: "What's your name?" There are forty notebooks in the room, and the blackboard doesn't know which one you mean. This is the most famous error message for beginners, and now you know what it wants to say.

### And why is main static?
When a program starts, there isn't a single object yet. Somebody has to make the first one. The JVM needs a method it can call *without* an object, and that's a static one. So now you can read the whole line:

@art tokens
{"unit":"word","lines":[{"name":"The door of every program","items":[["public","the JVM may call it from outside"],["static","there is no object yet"],["void","nothing comes back"],["main","the name the JVM looks for"],["String[] args","words from the command line"]]}]}
Five words that were magic in chapter 2.
@end

## The static block
```run
class Config {
    static final Map<String, Integer> PRICES = new HashMap<>();

    static {
        System.out.println("Setting up the prices once");
        PRICES.put("tea", 10);
        PRICES.put("coffee", 25);
    }
}

System.out.println("Start");
System.out.println(Config.PRICES.get("tea"));
System.out.println(Config.PRICES.get("coffee"));
```

It runs **once**, when the class is used for the first time. See how it came after "Start"? Good for things that need a few lines to prepare. You'll read it more often than you write it.

## Where does everything live?
Java has two large places in memory.

@art compare
{"left":{"title":"Stack","sub":"The desk","points":["One sheet for every method that is running","On it: its variables, primitives and addresses","The method ends, the sheet flies away"]},"right":{"title":"Heap","sub":"The store room","points":["Everything made with new: objects, arrays","Stays as long as somebody has its address","Then the garbage collector clears it away"]}}
The desk is small and very quick. The store room is big.
@end

Let's go through a program line by line:

```run
class Student {
    String name;
    int marks;
    Student(String name, int marks) { this.name = name; this.marks = marks; }
}

static void raise(Student s, int points) {
    s.marks += points;
    points = 0;
}

int bonus = 5;
Student asha = new Student("Asha", 80);
raise(asha, bonus);
System.out.println(asha.marks + " " + bonus);
```

@art heap
{"stack":[["main: bonus","5"],["main: asha",0],["raise: points","0"],["raise: s",0]],"heap":[["Student","name \"Asha\"","marks 85"]]}
The moment before `raise` ends. Two sheets lie on the desk, and both know the way to the same student.
@end

- `bonus` is still 5. `raise` only had a copy of it on its own sheet.
- `asha.marks` is 85. Both sheets held the address of the same object.

And now `StackOverflowError` makes sense too: a method that calls itself for ever puts sheet upon sheet until the pile hits the ceiling.

### Cleaning up
```run
class Student {
    String name;
    Student(String name) { this.name = name; }
}

Student a = new Student("Asha");
Student b = a;
a = null;
System.out.println(b.name);
b = null;
System.out.println("Now nobody can reach her card");
```

After `a = null` the object is safe, because `b` still knows the way. After `b = null` nobody does. Some day soon the **garbage collector** comes along and takes it away. You don't have to do anything. In C you'd have to clear it away yourself, and forgetting it is one of the oldest bugs in the world.

### A "stupid" question: static saves me the objects. Why not make everything static?
It works for a page or two. Then you need a *second* bank account, and there's only one balance, because there's only one blackboard. Static fields that change are also a nightmare to test: everybody writes on them, and nobody knows who did. Static for constants and small helpers. Objects for everything that has a life. *Blackboard ek hai, notebook sabki apni.*

## Practice
::: try Give every new `Ticket` its own number: 1, 2, 3 and so on, by itself.
```run
class Ticket {
    private static int next = 1;
    final int number;

    Ticket() { number = next++; }
}

new Ticket();
new Ticket();
System.out.println(new Ticket().number);
```
The counter is static, the number isn't. That's how the token machine at the bank works.
:::
::: ask Can a static method use a non-static field?
Not directly, because it has no `this`. If you hand it an object, it can: `static void show(Student s) { System.out.println(s.name); }`.
:::
::: ask Stack or heap: where is the array in `int[] a = {1, 2, 3};`?
The array lives on the heap, like every object. The variable `a`, with its address, lies on the stack.
:::
::: ask When does the garbage collector take an object?
At some time after nobody can reach it any more. You can't force it. `System.gc()` is only a polite request.
:::

::: remember
`static` belongs to the class, one for all. No object, no `this`. Methods work on the stack, objects live on the heap, and the garbage collector clears up.
:::
