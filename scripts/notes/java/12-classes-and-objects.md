# Classes and Objects
> Why objects exist, how a class is a plan and an object the real thing, fields and methods, what this means, null, and what happens when you print an object.
part: Thinking in objects
---
A school office before computers. For every student there's one card in the cabinet: name, class, fees paid. Need something about Asha? Take *her* card. Nobody would keep one long list of all names, another of all classes and a third of all fees, and hope that line 27 is the same person in all three.

But that's exactly how our programs have looked so far.

## The trouble with separate arrays
```run
String[] names = {"Asha", "Ravi", "Meera"};
int[] marks = {88, 25, 91};

Arrays.sort(names);
System.out.println(names[1] + " " + marks[1]);
```

We sorted the names, and now Meera has Ravi's 25 marks. The things that belong together weren't together. We want *cards*.

## A class is the empty form, an object is the filled one
```run
class Student {
    String name;
    int marks;
}

Student a = new Student();
a.name = "Asha";
a.marks = 88;

Student b = new Student();
b.name = "Ravi";
b.marks = 25;

System.out.println(a.name + " " + a.marks);
System.out.println(b.name + " " + b.marks);
```

- The **class** `Student` says what's on every card. It's printed once.
- `new Student()` takes a fresh card from the pile. That's an **object**.
- `name` and `marks` are **fields**. Every object has its own.
- The dot means "of": `a.name` is the name *of* a.

@art compare
{"left":{"title":"Class","sub":"The plan","points":["Written once","Says which fields and methods there are","Lives in your code"]},"right":{"title":"Object","sub":"The real thing","points":["Made with new, as many as you like","Has its own values","Lives in memory while the program runs"]}}
One plan of a house, forty houses. Painting one of them blue doesn't change the others.
@end

In your own project each class usually gets its own file: `Student.java`.

## Objects can do things
Data alone is only half of it. Who should know whether a student has passed? The student card itself:

```run
class Student {
    String name;
    int marks;

    boolean passed() {
        return marks >= 33;
    }

    void addBonus(int points) {
        marks = Math.min(100, marks + points);
    }
}

Student ravi = new Student();
ravi.name = "Ravi";
ravi.marks = 25;

System.out.println(ravi.passed());
ravi.addBonus(10);
System.out.println(ravi.marks + " " + ravi.passed());
```

Look: no `static` here. These methods belong to an *object*. Inside, `marks` simply means "my marks". If Asha's card is asked, it's hers. If Ravi's is asked, it's his.

That's the whole idea of object-oriented programming: **keep the data and the work that belongs to it in one place.** If the pass mark becomes 40 one day, you change one line in one class.

## this: me, the one you're talking to
```run
class Student {
    String name;

    void rename(String name) {
        this.name = name;
    }

    void introduce() {
        System.out.println("I am " + this.name);
    }
}

Student s = new Student();
s.rename("Meera");
s.introduce();
```

In `rename` there are two things called `name`: the parameter and the field. The nearer one wins, so `name` alone is the parameter. `this.name` says clearly: *my* field.

::: mistake
`name = name;` without `this`. The parameter is put into itself, the field stays `null`, and Java doesn't say a word. When a field is mysteriously empty, look here first.
:::

## The variable is not the object
```run
class Student { String name; int marks; }

Student a = new Student();
a.name = "Asha";

Student b = a;
b.name = "Diya";
System.out.println(a.name);
```

There's only **one** `new`, so there's only one object. `b = a` copied the address.

@art heap
{"stack":[["a",0],["b",0]],"heap":[["Student","name \"Diya\"","marks 0"]]}
Count the `new`s, and you know how many objects there are.
@end

And did you see `marks 0`? Fields get a starting value by themselves: 0, `false`, or `null` for text and objects. Variables inside methods don't.

### null: no object there
```run
class Student { String name; Student partner; }

Student a = new Student();
a.name = "Asha";

if (a.partner == null) System.out.println("No partner yet");

a.partner = new Student();
a.partner.name = "Ravi";
System.out.println(a.name + " works with " + a.partner.name);
```

A field may hold another object, and that one another. That's how real programs are knitted together: an order has a customer, a customer has an address. And wherever something could be missing, you'll check for `null`.

## Printing an object
```run
class Student {
    String name;
    int marks;

    @Override
    public String toString() {
        return name + " (" + marks + ")";
    }
}

Student s = new Student();
s.name = "Asha";
s.marks = 88;
System.out.println(s);
```

Without `toString`, Java would print something like `Student@4e50df2e`: the class and a number. Every object has a `toString` from birth, but it can't know what matters to you. You write a better one, and `println` uses it by itself. What `@Override` means comes in the chapter on inheritance.

## Many objects
```run
class Student {
    String name;
    int marks;
}

static Student make(String name, int marks) {
    Student s = new Student();
    s.name = name;
    s.marks = marks;
    return s;
}

Student[] all = {make("Ravi", 25), make("Asha", 88), make("Meera", 91)};

Student best = all[0];
for (Student s : all) {
    if (s.marks > best.marks) best = s;
}
System.out.println(best.name + " is first with " + best.marks);
```

Name and marks can't get separated any more. They travel together. The helper `make` is a bit clumsy, though. There's a nicer way to fill a new object, and it's the next chapter.

::: class
Build a cricket team this way with a friend: class `Player`, eleven objects, a method `bat(int runs)`. Sooner or later you'll argue about whether the *team* should count the runs or the *player*. That argument is object-oriented design. Everything else is typing.
:::

### How do I find the classes in a task?
Read it and underline. "A **customer** *orders* **dishes**. Every dish has a *name* and a *price*. The **bill** *adds them up*."

- **Things** become classes: Customer, Dish, Bill.
- What a thing **has** becomes a field: name, price.
- What it **does** becomes a method: order, add up.

### A "stupid" question: is String a class then?
Yes! And now many old riddles solve themselves. The capital S. The dot in `name.length()`. Why it can be `null`. Scanner is a class too, and you've written `new Scanner(...)` since chapter 4. *Aap objects pehle se use kar rahe the, bas naam nahi pata tha.*

## Practice
::: try Write a class `BankAccount` with an owner and a balance, and methods to pay in and take out. Nobody may take out more than there is.
```run
class BankAccount {
    String owner;
    double balance;

    void payIn(double amount) { balance += amount; }

    boolean takeOut(double amount) {
        if (amount > balance) return false;
        balance -= amount;
        return true;
    }
}

BankAccount a = new BankAccount();
a.owner = "Asha";
a.payIn(1000);
System.out.println(a.takeOut(300) + " " + a.balance);
System.out.println(a.takeOut(5000) + " " + a.balance);
```
But anybody can still write `a.balance = 1000000;`. That shouldn't be possible, should it? See you in the next chapter.
:::
::: ask How many objects? `Student a = new Student(); Student b = new Student(); Student c = b;`
Two. Two `new`s, three variables.
:::
::: ask What's the difference between a field and a local variable?
A field belongs to an object, lives as long as that object, and has a starting value. A local variable lives inside a method, dies at its closing bracket, and must be filled before you read it.
:::

::: remember
The class is the plan, the object is the house. `new` builds one. Data and the work on it live together. `this` means me.
:::
