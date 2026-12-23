# What Python Is and How It Runs
> What a program is, why people start with Python, and what really happens between pressing Run and seeing the answer.
---
## A program is a list of instructions
Think of a recipe for chai. Boil water. Add tea leaves. Add milk. Wait two minutes. Anyone who can read it gets the same chai, if they follow the steps in order.

A **program** is a recipe for a computer. The computer does exactly what is written, in order, and never guesses what you meant. Here is a complete Python program:

```run
print("Water is boiling")
print("Adding tea leaves")
print("Chai is ready")
```

Three instructions, three lines of output, top to bottom. `print` means "show this on the screen".

Under every example in these notes there's a **Run it yourself** button. Change the words, run it again, and see what happens. You can't break anything.

Computers are fussy about spelling. Write `Print` with a capital P:

```run fails
Print("Chai is ready")
```

Python says the name `Print` isn't defined. It isn't angry. It's telling you exactly what it couldn't understand. Reading error messages calmly is half of programming.

## Why people choose Python
The same task, printing one line, in two languages. Java first:

```java
public class Main {
    public static void main(String[] args) {
        System.out.println("Namaste");
    }
}
```

And Python:

```run
print("Namaste")
```

Both are good languages. But on your first day, Python lets you think about the problem instead of the brackets. That's why it's used for teaching, and also for serious work:

| Where | What Python does there | Tools you'll hear about |
|---|---|---|
| Data and AI | Cleans data, trains models | pandas, NumPy, PyTorch |
| Websites and APIs | Answers requests from apps | Django, Flask, FastAPI |
| Automation | Renames 500 files, fills reports | Plain Python |
| Testing | Checks that other software works | pytest, Selenium |

Where is it weaker? Phone apps and heavy 3D games are usually made with other languages, and a plain Python loop is slower than the same loop in C or Java. Choose a tool for the job, not because it's famous.

## From your file to the answer
Your computer's processor doesn't know Python. It knows only very small number instructions. So someone has to translate.

@art flow
{"items":[["Your file, main.py","Text that you wrote"],["Compiler inside Python","Checks the grammar and turns it into bytecode"],["Python Virtual Machine","Reads the bytecode and does it, one step at a time"],["Screen","You see the output"]]}
All of this happens in the moment after you press Run.
@end

**Bytecode** is a short, simple form of your program. It's easier for Python to follow than your text. You may notice a folder called `__pycache__` on your computer. That's saved bytecode, so a file that's imported again starts faster. You can delete the folder safely.

The program that does all this is called **CPython**, because it's written in C. It's the one you get from python.org, and when people say "Python", this is nearly always what they mean.

::: class
You tell your friend, "Bring two samosas". A translator repeats it in the shopkeeper's language as short notes: go, two, samosa, pay. Your words are the source code. The notes are the bytecode. The person who walks and does it is the virtual machine.
:::

So is Python compiled or interpreted? Both. It's compiled to bytecode, and the bytecode is interpreted. That's the complete answer, and interviewers like it.

### Grammar is checked first
Because the whole file is translated before anything runs, one missing bracket stops everything, even the lines above it:

```run fails
print("This line is fine")
print("This one is not"
```

The first line never printed. A mistake in the grammar is a **SyntaxError**. A mistake that shows up while running, such as dividing by zero, lets the earlier lines finish:

```run fails
print("This line is fine")
print(10 / 0)
```

## Names are labels, not boxes
In some languages you must announce what a name will hold: this is a number, for ever. Python doesn't ask.

```run
thing = 5
print(type(thing))

thing = "five"
print(type(thing))
```

The same name pointed to a number first and then to text. The **value** has a type. The **name** is only a label stuck on it. This is called **dynamic typing**.

@art flow
{"items":[["Name","thing, a label you can move"],["Object","5, the real value in memory, which knows it is an int"]],"plain":true}
A name points to an object. Assigning again moves the label. It doesn't change the old object.
@end

Python is also **strongly typed**. It won't mix unlike things and hope for the best:

```run fails
print("Roll number " + 5)
```

Text and a number can't be glued with `+`. Say what you want and it works:

```run
print("Roll number " + str(5))
print("Roll number", 5)
```

::: mistake
"Python has no types." It has types everywhere. It just checks them while running, not before.
:::

## Two ways to talk to Python
**The prompt**, also called the REPL. Type `python3` (or `python` on Windows) in a terminal and you get `>>>`. Every line is answered at once. It's a calculator with a brain, and it's perfect for small experiments.

```text
>>> 24 * 60
1440
>>> "chai".upper()
'CHAI'
```

**A file**, for anything you want to keep. Save it as `hello.py` and run:

```bash
python3 hello.py
```

In a file, nothing is shown unless you print it. Forgetting that is why many first programs "do nothing".

### Comments
Anything after `#` is for people. Python skips it.

```run
# Fees are in rupees, for one month
fee = 1500
print(fee * 3)  # three months
```

### A "stupid" question: is it really named after the snake?
No! After *Monty Python*, a British comedy group. The inventor, Guido van Rossum, was reading their scripts and wanted a name that was short and a little mysterious. The snake only came with the logo.

::: remember
A good comment says **why**, not what. `fee * 3  # multiply fee by 3` tells nobody anything.
:::

## Practice
::: try Print your name, your city and your favourite food on three lines.
```run
print("Asha")
print("Indore")
print("Poha")
```
:::
::: try Work out how many seconds there are in a day, and let Python do the multiplying.
```run
print(24 * 60 * 60)
```
:::
::: ask Is Python compiled or interpreted?
Both. Your file is compiled to bytecode, and the Python Virtual Machine interprets that bytecode.
:::
::: ask What is the difference between a SyntaxError and an error like ZeroDivisionError?
A SyntaxError is broken grammar. Python finds it before running, so nothing runs at all. A ZeroDivisionError happens while the program is running, so everything before that line has already been done.
:::
