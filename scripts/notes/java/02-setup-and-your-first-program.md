# Setup and Your First Program
> Installing the JDK, compiling and running by hand once, what every word of the first program means, and which editor to use.
part: First steps
---
The first day in a new kitchen. You don't cook a wedding dinner. You look where the knives are, light the stove once, and boil some water. If that works, the kitchen works. This chapter is the water.

## You can start without installing anything
Every example here has a **Run it yourself** button, and CodeCitadel has a Java lab. Use them today. Install Java when you want it on your own computer, and take your time with it.

## Installing the JDK
1. Get the JDK, version 21 or 25. Good places are **Adoptium** (the build is called Temurin) and **Oracle**.
2. Run the installer. On Windows, tick the boxes "Add to PATH" and "Set JAVA_HOME" if it offers them.
3. Close every terminal window, and open a new one.
4. Type this:

```text
java --version
javac --version
```

Two answers with a number? Done. You have Java.

### What are PATH and JAVA_HOME?
When you type `javac`, your computer has to find a program of that name. **PATH** is the list of folders where it looks. **JAVA_HOME** is one line that says in which folder your JDK lives, for other tools such as Maven or an editor.

::: mistake
"'javac' is not recognized as an internal or external command." You haven't broken anything. Java is installed, but its `bin` folder isn't in the PATH, or the terminal was open before you installed it. Open a new terminal first. If it's still there, run the installer again and tick the PATH box.
:::

## Your first program, by hand
Make a folder `java-practice`. In it, make a file called exactly `Main.java`, with this inside:

```run
public class Main {
    public static void main(String[] args) {
        System.out.println("Namaste, Java!");
    }
}
```

Then, in the terminal, inside that folder:

```text
javac Main.java
java Main
```

@art flow
{"items":[["javac Main.java","Checks your text. If it finds a mistake, it stops here and tells you the line"],["Main.class appears","Bytecode. Open it in an editor and you will only see strange signs"],["java Main","Starts the JVM and runs it. Without .class at the end!"]]}
Two commands, two different jobs. First check, then run.
@end

Do this by hand a few times. Later one button does it, and then you'll know what the button does.

## What does every word mean?
Nobody understands this line on the first day, and nobody has to. Come back to this table after the chapter on classes.

| Word | For now | Later you'll know |
|---|---|---|
| `public` | everybody may use it | access modifiers |
| `class Main` | a container for code, called Main | classes |
| `static` | works without making an object first | static members |
| `void` | gives nothing back | return types |
| `main` | the door through which the JVM comes in | |
| `String[] args` | a list of words you can hand over at the start | arrays |
| `System.out.println` | show a line | objects and methods |

The JVM looks for one exact thing: a method called `main`. That's where it starts, always.

### Three rules of writing
1. Every instruction ends with a **semicolon** `;`. It's the full stop of Java.
2. **Curly brackets** `{ }` hold things together. Every one that opens must close.
3. **Capital letters matter.** `System` is right, `system` is an error. The file name must match the public class: `Main` lives in `Main.java`.

```run fails
System.out.println("One")
System.out.println("Two");
```

Read the message slowly. It even says what it was missing. Java is strict, but it isn't rude.

### print, println, and a new line
```run
System.out.print("Poha ");
System.out.print("and ");
System.out.println("chai");
System.out.println("Total:\t40\nThank you!");
```

`print` stays on the line, `println` moves to the next. Inside the quotes, `\n` is a new line, `\t` is a jump to the right, and `\"` is a quote that doesn't end the text.

## Notes for people: comments
```run
// Java doesn't read this line.
System.out.println("Fee: 1500"); // nor what stands here

/*
   For longer notes.
   Say why you did something. What it does, the code says already.
*/
```

There's a third kind, `/** ... */`, called **Javadoc**. Editors show it when somebody points at your method.

## Choosing an editor
@art family
{"items":[["IntelliJ IDEA","Best for Java","Knows Java deeply and finds mistakes while you type. There is a free edition","Start here if your laptop has 8 GB or more"],["VS Code","Light","Install the Extension Pack for Java. Good if you use it for the web already","A good second choice"],["Eclipse","The old hand","Free, and still used in many companies and colleges","If your college uses it"],["Plain editor + terminal","For the first two days","Slow, but you see what really happens","Everybody should do it once"]]}
Any of them is fine. Changing editors every week is the only wrong choice.
@end

## JShell: ask Java a quick question
For one line you don't need a file. Type `jshell` in the terminal:

```text
jshell> 17 % 5
$1 ==> 2

jshell> "indore".toUpperCase()
$2 ==> "INDORE"

jshell> /exit
```

It answers at once, like a calculator that speaks Java. Good for "what happens if...".

### A shorter first program
For a long time beginners complained about all those words, and Java listened. Since Java 25 this is a whole program:

```java
void main() {
    IO.println("Namaste, Java!");
}
```

Nice for small tries. Companies, colleges, exams and older versions use the long form, so learn that one. These notes use it too.

### A "stupid" question: do I have to know "public static void main" by heart?
Your fingers will know it after a week, and every editor writes it for you: in IntelliJ, type `main` and press Tab. Understanding it is worth more, and that comes by itself in chapter 14. *Abhi ke liye, darwaza samajh lo.*

## Practice
::: try Print your name, your city and your favourite food on three lines, with only one `println`.
```run
System.out.println("Asha\nIndore\nJalebi");
```
:::
::: try Break it in three ways: leave out a bracket, write `system` with a small s, and forget a quote. Write down what Java says each time.
A missing bracket gives "reached end of file while parsing". A small s gives "package system does not exist". A missing quote gives "unclosed string literal". Now you'll know them when they come by accident.
:::
::: ask You changed `Main.java`, and `java Main` still shows the old text. Why?
You ran the old bytecode. Compile again with `javac Main.java` first. An editor does this for you.
:::
::: ask Can one file hold two classes?
Yes, but only one of them may be `public`, and the file carries its name. Each class still gets its own `.class` file.
:::

::: remember
`javac` checks and translates, `java` runs. The JVM comes in through `main`. Semicolons end, brackets hold, capitals matter.
:::
