# What Java Is
> What a program really is, why Java was made, how the same file runs on every computer, and what JDK, JRE and JVM mean without the fog.
part: First steps
---
Your nani in Bhopal has a recipe for poha. She writes it in Hindi. Your friend in Chennai only reads Tamil, and your friend in Berlin only reads German. You could translate the recipe again for every friend you ever make. Or you could write it once, in a simple picture language, and send a small helper along who reads the pictures aloud in whatever language that kitchen speaks.

Java did the second thing. That one idea made it famous.

## A program is a list of instructions
A computer is quick and has no imagination. It does exactly what the list says, in the order it says.

```run
System.out.println("Put water on the stove");
System.out.println("Add tea and sugar");
System.out.println("Add milk and wait");
```

Three instructions, three lines on the screen. `System.out.println` means "show this line". Why it has such a long name comes later. For now, read it as one word: **print**.

The chip inside your computer doesn't understand these words. It only knows very small steps, written in numbers. That's called **machine code**, and every kind of chip has its own. Somebody has to translate.

## The problem: every computer speaks differently
Before Java, a program was translated for one kind of computer. Windows got its version, a Mac got another one, and a machine at the bank a third. One small change meant translating and testing it all again.

In 1991 a team at Sun Microsystems, led by James Gosling, wanted to write programs for all sorts of devices. In 1995 they showed Java to the world, with a promise: **write once, run anywhere**. People shorten it to WORA.

## The trick: bytecode and the JVM
Java doesn't translate straight into machine code. It stops halfway.

@art flow
{"items":[["You write Main.java","Words that people can read"],["The compiler javac checks and translates it","Out comes Main.class, full of bytecode. That is the picture language"],["The JVM reads the bytecode","There is one JVM for Windows, one for Mac, one for Linux"],["Your computer does the work","In its own machine code"]]}
You make the bytecode once. The JVM on each computer does the last bit of translating.
@end

**Bytecode** belongs to no real computer. It's written for an imaginary one, the **Java Virtual Machine**, or **JVM**. And a JVM exists for nearly everything: laptops, servers, the big machines in a bank.

::: class
A phone charger with changeable pins. The charger is your bytecode, always the same. The pin is the JVM: one for India, one for Germany, one for America. You never open the charger.
:::

### A "stupid" question: so is the JVM the same on every computer?
No, and that's the whole point! The bytecode is the same everywhere. The JVM is different on each system, because it has to speak to *that* system. *Charger wahi, pin alag.*

## JDK, JRE and JVM
These three confuse everybody in the first week, and they come up in every interview.

@art nest
{"layers":[["The kit for people who write Java","JDK"],["Everything that is needed to run Java","JRE"],["The engine that runs the bytecode","JVM"]]}
Each one sits inside the next. You install the JDK and get all three.
@end

| | What it is | Who needs it |
|---|---|---|
| **JVM** | The engine. Reads bytecode and runs it | Every running Java program |
| **JRE** | The JVM plus the ready-made library: text, lists, files, dates | Somebody who only wants to *run* a program |
| **JDK** | The JRE plus the tools: the compiler `javac`, the debugger and more | You |

Since Java 11 there's no JRE to download by itself any more. You take the JDK.

## Is Java slow, then?
If the JVM has to translate while the program runs, doesn't that cost time? At the start, a little. Then comes the **JIT compiler** (just in time). The JVM watches which parts of your program run again and again. Those parts it translates into real machine code once, very carefully, and keeps the result.

@art compare
{"left":{"title":"The first few hundred times","sub":"Reading aloud","points":["Each instruction is translated and done","Slower, but it starts at once"]},"right":{"title":"After that","sub":"Known by heart","points":["The busy part is now machine code","Nearly as quick as C, sometimes just as quick"]}}
That's why a Java server gets quicker during its first minutes. People say it's warming up.
@end

::: ask So is Java compiled or interpreted?
Both. `javac` compiles your words into bytecode. The JVM first interprets that bytecode, and the JIT compiles the busy parts into machine code. If an interviewer asks, that is the answer they hope for.
:::

## What Java is like
- **Strict.** You must say what kind of thing every box holds. That feels slow in the first week. Later it catches your mistakes before the program even starts.
- **Object-oriented.** A program is built out of small pieces that each look after their own data. That's the second half of these notes.
- **Careful with memory.** You make things, and Java clears them away when nobody needs them. This is called **garbage collection**.
- **Loyal.** Code from twenty years ago usually still runs. Banks love that.

### Where you've already met it
Large banks and shops run their servers on Java, very often with Spring Boot. Many Android apps are written in Java or in its younger cousin Kotlin. Minecraft's first edition is Java. And so is a lot of the software that moves huge amounts of data around.

::: mistake
"Java and JavaScript are nearly the same." They're as close as *car* and *carpet*. JavaScript was named that way in 1995 because Java was fashionable. JavaScript lives mostly in web pages, and has its own notes here.
:::

## Which version?
A new Java comes out every six months. Companies stay with those that are looked after for years, called **LTS** (long-term support): 8, 11, 17, 21 and 25. Everything in these notes is fine from 17 on, and the page tells you when something needs a newer one. The buttons on this page run Java 25.

## Check yourself
::: ask What does `javac` do, and what does `java` do?
`javac Main.java` checks your text and turns it into bytecode, `Main.class`. `java Main` starts a JVM, which runs that bytecode.
:::
::: ask Is the JVM platform independent?
No. Java *programs* are, because bytecode is the same everywhere. The JVM itself is made for each system.
:::
::: ask Your friend has Windows and you have a Mac. You send them only `Main.class`. Will it run?
Yes, if their Java is as new as yours or newer. An older JVM refuses bytecode from a newer compiler, with an `UnsupportedClassVersionError`.
:::
::: try Change the tea program above so that it prints your own recipe, in five lines.
Press **Run it yourself** and put five `System.out.println("...");` lines, each with its own quotes and its own semicolon. Then leave out one semicolon on purpose and read what Java tells you. You'll see that message a hundred more times, so say hello to it now.
:::

::: remember
You write `.java`, the compiler makes `.class`, and the JVM runs it anywhere. JDK to write, JRE to run, JVM is the engine.
:::
