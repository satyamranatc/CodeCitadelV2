# Object-Oriented Programming
> Classes and objects from zero: what self means, inheritance, hiding details, and the special double-underscore methods.
---
## Why classes exist
You keep a student's name, marks and fees. With plain variables, forty students means a hundred and twenty variables. With dictionaries it's better, but the functions that work on them are scattered around your file, and nothing stops a typo in a key.

A **class** keeps the data and the work that belongs to it together.

```run
class Student:
    def __init__(self, name, marks):
        self.name = name
        self.marks = marks

    def passed(self):
        return self.marks >= 33

asha = Student("Asha", 88)
ravi = Student("Ravi", 25)

print(asha.name, asha.passed())
print(ravi.name, ravi.passed())
```

::: class
A class is the architect's plan of a house. An **object** is a real house built from it. One plan, many houses. Painting one house blue doesn't change the others, or the plan.
:::

### What happens in Student("Asha", 88)
@art flow
{"items":[["Python makes an empty object","A new house with nothing in it"],["__init__ runs","self is that new object"],["self.name = name","The values are stored on it"],["asha points to it","Ready to use"]]}
`__init__` is called the constructor. It fills the object. It never returns anything.
@end

### What is self?
`self` is the object the method was called on. When you write `asha.passed()`, Python really does `Student.passed(asha)`. So inside, `self.marks` means **asha's** marks.

```run
class Student:
    def __init__(self, name):
        self.name = name

    def hello(self):
        return f"I am {self.name}"

asha = Student("Asha")
print(asha.hello())
print(Student.hello(asha))
```

::: mistake
Forgetting `self` in the method:
```run fails
class Student:
    def hello():
        return "Hi"

Student().hello()
```
"Takes 0 positional arguments but 1 was given". You gave nothing, so who did? Python did. It always sends the object itself.
:::

## One each, or shared by all
A value set on `self` belongs to one object. A value written directly in the class is shared.

```run
class Student:
    institute = "The Prime Step"

    def __init__(self, name):
        self.name = name

a, b = Student("Asha"), Student("Ravi")
Student.institute = "Prime Step, Indore"
print(a.name, "|", a.institute)
print(b.name, "|", b.institute)
```

::: mistake
A list written directly in the class, like `marks = []`. Every object shares that one list, and Ravi's marks turn up in Asha's report. Make lists inside `__init__`.
:::

### Three kinds of method
```run
class Student:
    count = 0

    def __init__(self, name):
        self.name = name
        Student.count += 1

    @classmethod
    def from_text(cls, line):
        return cls(line.split(",")[0])

    @staticmethod
    def is_valid(marks):
        return 0 <= marks <= 100

s = Student.from_text("Meera,91")
print(s.name, Student.count, Student.is_valid(120))
```

| Kind | First parameter | Use it for |
|---|---|---|
| Normal | `self`, the object | Work on one object |
| `@classmethod` | `cls`, the class | Another way to make an object |
| `@staticmethod` | Nothing | A helper that simply belongs here |

## Inheritance: build on what exists
A teacher and a student both have a name and can log in. Write that once, in a **parent** class.

```run
class Person:
    def __init__(self, name):
        self.name = name

    def login(self):
        return f"{self.name} logged in"

class Teacher(Person):
    def __init__(self, name, subject):
        super().__init__(name)
        self.subject = subject

t = Teacher("Kavita", "Python")
print(t.login())
print(t.subject)
print(isinstance(t, Person))
```

`super().__init__(name)` says: "parent, do your part first". Forget it, and `self.name` is never set.

Use inheritance when you can honestly say "**is a**". A teacher is a person: good. A car **has an** engine: then keep the engine as a value inside the car. That's called **composition**, and it's often the better choice.

### More than one parent
A class can have several parents. Python decides whose method to use with a fixed order, the **MRO** (method resolution order):

```run
class A:
    def hi(self): return "A"
class B(A):
    def hi(self): return "B"
class C(A):
    def hi(self): return "C"
class D(B, C):
    pass

print(D().hi())
print([c.__name__ for c in D.__mro__])
```

Left to right, children before parents.

## Hiding the inside
You use a fan by its switch. You don't touch the wires. **Encapsulation** means the same: give people a few safe methods, and keep the rest to yourself.

```run
class Account:
    def __init__(self, balance):
        self._balance = balance

    @property
    def balance(self):
        return self._balance

    def withdraw(self, amount):
        if amount > self._balance:
            raise ValueError("Not enough money")
        self._balance -= amount

acc = Account(500)
acc.withdraw(200)
print(acc.balance)
```

`@property` lets people read `acc.balance` like a value, without brackets. They can't set it:

```run fails
class Account:
    @property
    def balance(self):
        return 500

acc = Account()
acc.balance = 1_000_000
```

| Written as | Meaning |
|---|---|
| `name` | Anyone may use it |
| `_name` | Please leave this alone. It's a request, not a lock |
| `__name` | Python changes the name to `_Account__name`, so a child class can't overwrite it by accident |

### A "stupid" question: why do I have to write self everywhere?
Because a hundred students share one method. When you say "raise the marks", somebody has to say *whose*. `self` is the pointing finger. Python wants to see it, other languages hide it.

::: remember
Python has no truly private data. `_name` works because programmers respect it.
:::

## Polymorphism: same name, own behaviour
The same call does the right thing for each object.

```run
class Card:
    def pay(self, amount):
        return f"₹{amount} by card"

class UPI:
    def pay(self, amount):
        return f"₹{amount} by UPI"

for method in [Card(), UPI()]:
    print(method.pay(250))
```

There's no shared parent here, and it still works. Python only asks: does it have a `pay` method? This is **duck typing**. If it walks like a duck and quacks like a duck, it's a duck.

When you **want** to force every child to have a method, use an abstract class:

```run fails
from abc import ABC, abstractmethod

class Payment(ABC):
    @abstractmethod
    def pay(self, amount): ...

class Cash(Payment):
    pass

Cash()
```

## Double-underscore methods
Print one of your objects and you get something ugly. Teach it better manners:

```run
class Money:
    def __init__(self, rupees):
        self.rupees = rupees

    def __str__(self):
        return f"₹{self.rupees}"

    def __repr__(self):
        return f"Money({self.rupees})"

    def __add__(self, other):
        return Money(self.rupees + other.rupees)

    def __eq__(self, other):
        return isinstance(other, Money) and self.rupees == other.rupees

a, b = Money(100), Money(50)
print(a + b)
print([a, b])
print(a == Money(100))
```

| You write | Python calls |
|---|---|
| `print(a)` | `a.__str__()` |
| `a + b` | `a.__add__(b)` |
| `a == b` | `a.__eq__(b)` |
| `len(a)` | `a.__len__()` |
| `a[0]` | `a.__getitem__(0)` |
| `for x in a` | `a.__iter__()` |

`__str__` is for people. `__repr__` is for programmers, and it's what you see inside a list. If you write only one, write `__repr__`.

## Practice
::: try Make a `Rectangle` class with an area, and let `==` compare areas.
```run
class Rectangle:
    def __init__(self, width, height):
        self.width = width
        self.height = height

    @property
    def area(self):
        return self.width * self.height

    def __eq__(self, other):
        return self.area == other.area

print(Rectangle(4, 5).area)
print(Rectangle(4, 5) == Rectangle(2, 10))
```
:::
::: try Make a shopping `Cart` that works with `len()` and gives a total.
```run
class Cart:
    def __init__(self):
        self.items = []

    def add(self, name, price):
        self.items.append((name, price))

    def __len__(self):
        return len(self.items)

    def total(self):
        return sum(price for _, price in self.items)

cart = Cart()
cart.add("Notebook", 60)
cart.add("Pen", 10)
print(len(cart), "items, total", cart.total())
```
:::
::: ask What are the four pillars of OOP?
**Encapsulation**: keep data and its methods together, and hide the details. **Abstraction**: show what it does, not how. **Inheritance**: build a class on another. **Polymorphism**: the same call behaves correctly for different objects. Give one small example for each and you'll stand out.
:::
