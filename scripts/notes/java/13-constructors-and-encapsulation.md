# Constructors and Encapsulation
> Making objects that are complete from their first moment, several constructors with this(), private fields with guarded doors, and the four access levels.
part: Thinking in objects
---
You buy a new phone, and in the box is only the glass. The battery comes on Thursday, the software you have to ask for. Nobody would sell that. But `new Student()` followed by three lines of filling in is just that: an object which is half finished for a while. And anybody can open the back and pull at the wires.

This chapter fixes both.

## The constructor: complete from the start
```run
class Student {
    String name;
    int marks;

    Student(String name, int marks) {
        this.name = name;
        this.marks = marks;
    }
}

Student a = new Student("Asha", 88);
System.out.println(a.name + " " + a.marks);
```

A **constructor** looks like a method with two differences: it has **the same name as the class**, and it has **no return type**, not even `void`. It runs exactly once, at `new`.

@art flow
{"items":[["new makes room in memory","With 0 and null in every field"],["The constructor runs","this is the new object"],["The fields are filled","this.name = name"],["You get the address","And a now points to a finished student"]]}
There's no moment in which somebody could see a student without a name.
@end

::: mistake
`void Student(String name) { ... }`. With `void` in front it's a normal method that happens to be called Student. No error, and your fields stay empty.
:::

### Where did new Student() go?
```run fails
class Student {
    String name;
    Student(String name) { this.name = name; }
}

Student s = new Student();
```

As long as you write no constructor, Java gives you an empty one, the **default constructor**. As soon as you write your own, it's gone. That's good! You've just said: no student without a name.

## Several ways in
```run
class Student {
    String name;
    int marks;
    String city;

    Student(String name, int marks, String city) {
        this.name = name;
        this.marks = marks;
        this.city = city;
    }

    Student(String name, int marks) {
        this(name, marks, "Indore");
    }

    Student(String name) {
        this(name, 0);
    }
}

Student a = new Student("Asha", 88, "Bhopal");
Student b = new Student("Ravi", 61);
Student c = new Student("Meera");
System.out.println(a.city + ", " + b.city + ", " + c.city + " " + c.marks);
```

That's **constructor overloading**. `this(...)` with brackets calls *another constructor of the same class*. So the real work stands in one place only, and the short ones fill in sensible values.

| | Means |
|---|---|
| `this.name` | my field |
| `this(...)` | my other constructor. Put it on the first line |

## The open cash box
```run
class BankAccount {
    double balance;
}

BankAccount a = new BankAccount();
a.balance = 1000;
a.balance = -999999;
System.out.println(a.balance);
```

A balance of minus a million. No bank rule was asked, because there was no door where one could stand. Now with doors:

```run
class BankAccount {
    private final String owner;
    private double balance;

    BankAccount(String owner) {
        this.owner = owner;
    }

    void payIn(double amount) {
        if (amount <= 0) throw new IllegalArgumentException("Pay in more than zero");
        balance += amount;
    }

    boolean takeOut(double amount) {
        if (amount <= 0 || amount > balance) return false;
        balance -= amount;
        return true;
    }

    double getBalance() { return balance; }
    String getOwner() { return owner; }
}

BankAccount a = new BankAccount("Asha");
a.payIn(1000);
System.out.println(a.takeOut(5000));
System.out.println(a.getOwner() + ": " + a.getBalance());
```

`private` means: only code *inside this class* may touch it. Everybody else has to use the doors, and at each door stands a guard with the rules. This is **encapsulation**: hide the inside, and offer a few safe ways in.

```run fails
class BankAccount {
    private double balance;
}

class Thief {
    void steal(BankAccount a) { a.balance = 0; }
}

new Thief().steal(new BankAccount());
```

::: class
At the bank you don't walk into the vault. You go to the counter. The cashier checks your signature, looks at the balance, and only then does something. The vault can be moved to another floor, and you'd never notice.
:::

That last sentence is worth reading twice. Because nobody outside knows how the balance is stored, you may change it later, from `double` to paise in a `long`, and not one other class breaks.

## Getters and setters
A method that only shows a field is a **getter**, one that changes it is a **setter**. The names are a habit that all of Java follows, and Spring relies on it: `getName()`, `setName(...)`, and for booleans `isActive()`.

```run
class Student {
    private String name;
    private int marks;

    Student(String name, int marks) {
        this.name = name;
        setMarks(marks);
    }

    String getName() { return name; }
    int getMarks() { return marks; }

    void setMarks(int marks) {
        if (marks < 0 || marks > 100) throw new IllegalArgumentException("Marks go from 0 to 100, not " + marks);
        this.marks = marks;
    }
}

Student s = new Student("Asha", 88);
s.setMarks(92);
System.out.println(s.getName() + " " + s.getMarks());
try {
    s.setMarks(920);
} catch (IllegalArgumentException e) {
    System.out.println(e.getMessage());
}
```

### A "stupid" question: if I write a getter and a setter for everything, isn't it open again?
You've spotted what many developers never do. Yes! A private field with a setter that checks nothing is just a public field with more typing. So: don't let your editor make all of them. First ask: does anybody outside *need* to change this? An account number: no setter. A balance: no setter either, but `payIn` and `takeOut`. *Darwaza utna hi, jitna zaroori ho.*

## Four levels of access
| Word | Same class | Same package | Child class elsewhere | Everybody |
|---|---|---|---|---|
| `private` | yes | | | |
| *(nothing)* | yes | yes | | |
| `protected` | yes | yes | yes | |
| `public` | yes | yes | yes | yes |

A **package** is a folder of classes that belong together. With no word in front you get "package private": visible to the neighbours, not to the street.

@art nest
{"layers":[["The whole city","public"],["The family, wherever they live, and the neighbours","protected"],["The neighbours in this street","nothing written"],["My own room","private"]]}
Start in your own room. Open up only as far as somebody really needs it.
@end

A simple rule carries you a long way: **fields private, methods that others need public, the rest private.**

## Objects that never change
```run
final class Point {
    private final int x, y;

    Point(int x, int y) { this.x = x; this.y = y; }

    Point move(int dx, int dy) { return new Point(x + dx, y + dy); }

    @Override public String toString() { return "(" + x + ", " + y + ")"; }
}

Point a = new Point(2, 3);
Point b = a.move(5, 0);
System.out.println(a + " " + b);
```

All fields `final`, no setters, and a change gives you a new object. Do you recognise it? String works exactly like that. Such objects are easy to trust, because nobody can change them behind your back. Java even has a short form for them, the **record**: `record Point(int x, int y) {}`. Java Advanced shows it in detail.

## Practice
::: try Write a class `Rectangle` with a constructor for width and height, one more for a square, and a method `area()`. Sides of zero or less are refused.
```run
class Rectangle {
    private final double width, height;

    Rectangle(double width, double height) {
        if (width <= 0 || height <= 0) throw new IllegalArgumentException("A side must be larger than zero");
        this.width = width;
        this.height = height;
    }

    Rectangle(double side) { this(side, side); }

    double area() { return width * height; }
}

System.out.println(new Rectangle(4, 2.5).area() + " " + new Rectangle(3).area());
```
:::
::: ask Can a constructor be private?
Yes. Then nobody outside can write `new`. You do that when a class wants to decide itself how it's made, for example when there should only ever be one of it.
:::
::: ask Encapsulation in one sentence?
Data and the rules for it sit in one class, the data is private, and the outside can only reach it through methods that check.
:::
::: ask Why is `this.name = name` needed in a constructor?
Because the parameter has the same name and hides the field. `this.` says which one you mean.
:::

::: remember
A constructor gives you finished objects. Fields are private, and doors have guards. Write a setter only if somebody needs one.
:::
