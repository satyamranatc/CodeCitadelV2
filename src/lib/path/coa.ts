import { ask, scene, type Path } from "./types";

export const COA: Path = {
  id: "coa", name: "Computer Architecture", art: "chip", guide: "Chip", line: "Open the machine and build it again",
  about: "From a single switch to a processor that runs your program. You flip the bits, wire the gates and step the CPU yourself.",
  levels: [
    { name: "Only on and off", goal: "How two states are enough for numbers, letters and pictures.", art: "blocks", chapters: [
      { slug: "binary", title: "Counting with switches", hook: "A computer has no fingers. It has billions of switches, and each knows only on and off.", steps: [
        scene("Why only two?", `Electricity is never exact. If ten voltages stood for ten digits, a little noise would turn a 6 into a 7.

With only two, *low* and *high*, small disturbances don't matter. So a computer counts with two digits, 0 and 1. One of them is a *bit*.`, undefined, "Two states, because two are easy to tell apart."),
        scene("Each place is worth double", `In 357, each place is worth ten times the one to its right. With switches, each place is worth *twice* as much: 1, 2, 4, 8, 16, 32, 64, 128.

Add up the places that are on. Flip the switches and make the numbers below.`, { v: "bits", targets: [5, 12, 100, 255] }, "Eight bits are a byte: 0 to 255."),
        ask("What is 1010 in our usual numbers?", ["10", "1010", "5", "12"], "The places 8 and 2 are on. 8 + 2 = 10."),
        scene("The quick way to binary", `You want 100. Which is the largest place that fits? 64. That leaves 36. Then 32, and 4 are left. Then 4, and nothing is left.

So 64, 32 and 4 are on: \`01100100\`.`, { v: "order", items: ["Take the largest place that fits: 64", "Switch it on, 36 are left", "The next one that fits: 32", "Switch it on, 4 are left", "Switch on 4, nothing is left", "All the other places stay off"] }),
        scene("Short names for long rows", `Nobody likes to read 32 ones and zeros. So four bits at a time get one sign: 0 to 9, then A to F for 10 to 15. That's *hexadecimal*.

You already know it from CSS colours.`, { v: "cards", items: [["1111", "F, which is 15"], ["1010", "A, which is 10"], ["FF", "1111 1111, which is 255"], ["#FF0000", "Red 255, green 0, blue 0: pure red"]] }, "One hex digit is exactly four bits."),
      ], test: [
        ask("How many different values fit into 8 bits?", ["256", "255", "8", "16"], "Two to the power of eight. They run from 0 to 255."),
        ask("What is 6 in binary?", ["110", "101", "011", "111"], "4 and 2 are on, 1 is off."),
        ask("You add one more bit. What happens to the number of values?", ["It doubles", "It grows by one", "It grows by ten", "Nothing"], "Each old value now exists with a 0 and with a 1 in front."),
        ask("Why do computers use two states and not ten?", ["Two are easy to tell apart, even with noise", "Ten would be too colourful", "Because of a law", "Two use no electricity"], "Reliability is the whole reason."),
        ask("What is hex 1F in our usual numbers?", ["31", "15", "16", "115"], "1 times 16, plus F, which is 15."),
      ] },
      { slug: "negative", title: "Less than nothing", hook: "There is no minus sign in a switch. So how does a computer know what -5 is?", steps: [
        scene("Make the first place negative", `Here's a lovely trick. In eight bits, the first place is worth 128. Let's say it is worth *minus* 128. All the others stay as they are.

Then -1 is \`11111111\`: -128 and 127 more. This is called *two's complement*. Make the numbers below.`, { v: "bits", signed: true, targets: [-1, -128, -5, 127] }, "Eight signed bits: -128 to 127."),
        scene("Flip and add one", `A quick way to the opposite of a number: flip every switch, then add 1.

Why bother? Because now the machine can subtract by adding. 7 - 5 is 7 + (-5), and one adding machine does both.`, { v: "lines", title: "From 5 to -5", rows: [["00000101", "5"], ["11111010", "Every switch flipped"], ["11111011", "Plus 1. That's -5"]] }),
        ask("What's the largest number in 8 signed bits?", ["127", "128", "255", "64"], "The first switch is needed for the minus, so seven are left: 64 + 32 + 16 + 8 + 4 + 2 + 1."),
        scene("When it runs over", `What's 127 + 1 in eight signed bits? The carry flips the first switch, and the result is -128. This is an *overflow*.

It isn't a joke. In 1996 a number that didn't fit into 16 bits caused the Ariane 5 rocket to break up 37 seconds after launch.`, { v: "bits", from: 127, signed: true, targets: [-128] }, "A fixed number of bits can always run out."),
        ask("A Java int holds 2147483647. You add 1. What do you get?", ["-2147483648", "2147483648", "0", "An error message"], "32 signed bits, the same jump as from 127 to -128. Java doesn't warn you."),
      ], test: [
        ask("What's the value of the first bit in 8-bit two's complement?", ["-128", "128", "-1", "It's only a sign"], "It has a place value like the others, only negative."),
        ask("How do you turn 3 into -3?", ["Flip all the bits, then add 1", "Put a 1 in front", "Reverse the order", "Subtract 1"], "00000011, 11111100, 11111101."),
        ask("What's 11111111 as a signed number?", ["-1", "255", "-127", "0"], "-128 + 127 = -1. Without a sign it would be 255."),
        ask("Why is two's complement so practical?", ["One adder can add and subtract", "It saves half of the memory", "It's easier for people to read", "It has no limits"], "Subtracting becomes adding the opposite."),
        ask("What is an overflow?", ["The result needs more bits than there are", "The memory is full of files", "A program with too many lines", "Too much current"], "The bits that don't fit are lost, and the value jumps."),
      ] },
      { slug: "everything", title: "Everything is a number", hook: "A letter, a photo, 0.1. For the machine it's all the same: bits, and an agreement.", steps: [
        scene("Letters are numbers with an agreement", `The bits \`01000001\` can be the number 65, or the letter A. It depends on what we agreed. For text that's *Unicode*, a list that gives each character a number: A, अ, and even emoji.

*UTF-8* says how that number is stored, in one to four bytes.`, { v: "cards", items: [["A", "65, one byte"], ["a", "97, one byte. Exactly 32 more than A"], ["é", "233, two bytes"], ["अ", "2309, three bytes"]] }, "Bits mean nothing until we agree what they mean."),
        ask("How many bytes does the word \"Hi\" need in UTF-8?", ["2", "16", "1", "8"], "Two simple letters, one byte each. That's 16 bits."),
        scene("Numbers with a point", `For 3.14 or a billion, the computer writes numbers the way scientists do: a sign, the important digits, and how far the point is moved. The point *floats*.

32 bits are shared out: 1 for the sign, 8 for the exponent, 23 for the digits. Type a number.`, { v: "float", from: 0.1 }),
        scene("Why 0.1 + 0.2 isn't 0.3", `In our numbers, 1/3 never ends: 0.333… In binary, 1/10 never ends either. It has to be cut off somewhere, so what is stored is *nearly* 0.1.

Add two small errors, and you can see them.`, { v: "lines", title: "Try it in your browser's console", rows: [["0.1 + 0.2", "0.30000000000000004"], ["0.1 + 0.2 === 0.3", "false"], ["Math.abs(a - b) < 1e-9", "The right way to compare"], ["1999", "The right way for money: count paise, not rupees"]] }, "Never compare decimals with ===, never store money in them."),
        ask("How would you store ₹19.99 in a database?", ["As 1999 paise, a whole number", "As the float 19.99", "As a picture", "As 20"], "Whole numbers are exact. A decimal type in the database is fine as well."),
        scene("A picture is a table of numbers", `Each point of a photo is three numbers: how much red, green and blue, each 0 to 255. Three bytes.

A photo with 4,000 by 3,000 points is 36 million bytes. As a JPEG it's only about 4, because it leaves out what your eye hardly notices.`),
      ], test: [
        ask("What does Unicode do?", ["Gives each character a number", "Makes text bold", "Translates languages", "Compresses pictures"], "UTF-8 then says how that number is written in bytes."),
        ask("Why is 0.1 not stored exactly?", ["In binary it has no end", "It's too small", "Computers round everything", "It's a bug in JavaScript"], "It's the same in Python, Java and C."),
        ask("What are the three parts of a float?", ["Sign, exponent, fraction", "Red, green, blue", "Start, middle, end", "Bit, byte, word"], "1, 8 and 23 bits in a 32-bit float."),
        ask("How many bytes does one uncompressed RGB pixel need?", ["3", "1", "255", "24"], "One byte for each colour. That's 24 bits."),
        ask("The same byte is 65 once and A another time. Who decides?", ["The program that reads it", "The memory", "The keyboard", "The byte itself"], "Memory holds only bits. The meaning comes from whoever reads them."),
      ] },
    ] },
    { name: "Switches that think", goal: "From a transistor to a circuit that adds and one that remembers.", art: "bolt", chapters: [
      { slug: "gates", title: "The smallest decisions", hook: "Two wires in, one wire out. Everything a computer does is built from this.", steps: [
        scene("A switch without a finger", `A light switch needs a finger. A *transistor* is a switch that is pressed by electricity. So one switch can press the next one.

That's the whole secret. A modern chip has billions of them, each far smaller than a virus.`),
        scene("Three simple rules", `Put a few transistors together and you get a *gate*. Press the inputs A and B, and watch when the lamp goes on.

*AND*: both must be on. *OR*: one is enough. *NOT*: the opposite.`, { v: "gates", only: ["AND", "OR", "NOT"] }, "AND: both. OR: at least one. NOT: the opposite."),
        ask("A washing machine starts if the door is closed and the button is pressed. Which gate?", ["AND", "OR", "NOT", "None"], "Both conditions have to be true."),
        scene("Different, or not both", `*XOR* is on if exactly one input is on: if they're different. You'll need it in a minute, for adding.

*NAND* is AND with the opposite result. It looks boring, but you can build every other gate from it.`, { v: "gates", only: ["XOR", "NAND", "NOR"] }),
        scene("You already use them", `In your code, gates are called operators. The processor does them for 32 or 64 bits at once.`, { v: "cards", items: [["a && b", "AND"], ["a || b", "OR"], ["!a", "NOT"], ["a !== b, for two booleans", "XOR"]] }),
      ], test: [
        ask("When is the output of AND on?", ["Only if both inputs are on", "If one input is on", "If both are off", "Always"], "One is off? Then the output is off."),
        ask("What does XOR give for 1 and 1?", ["0", "1", "2", "It's broken"], "XOR asks: are they different? They aren't."),
        ask("What makes NAND special?", ["Every other gate can be built from it", "It needs no electricity", "It has three outputs", "It's the biggest one"], "NOR can do that too."),
        ask("Two light switches for one lamp: each one changes the light. Which gate?", ["XOR", "AND", "OR", "NAND"], "Whichever you flip, the result changes."),
        ask("What is a transistor in a computer?", ["A switch worked by electricity", "A small battery", "A kind of memory card", "A wire"], "Because one can switch the next, they can be put together to make logic."),
      ] },
      { slug: "adder", title: "A machine that adds", hook: "You learned it at school: write one digit, carry the other. Now teach it to some wires.", steps: [
        scene("One plus one", `Add two bits. 0 + 0 is 0, and 0 + 1 is 1. But 1 + 1 is 2, in binary \`10\`: write 0, carry 1.

Look closely. The digit you write is an *XOR*, and the carry is an *AND*. Two gates can add.`, { v: "cards", items: [["0 + 0", "write 0, carry 0"], ["0 + 1", "write 1, carry 0"], ["1 + 0", "write 1, carry 0"], ["1 + 1", "write 0, carry 1"]] }, "Sum: XOR. Carry: AND."),
        ask("Which gate gives the carry of two bits?", ["AND", "XOR", "OR", "NOT"], "There is something to carry only if both are 1."),
        scene("And now with a carry from the right", `From the second place on, there are three bits: two digits and what was carried over. That box is a *full adder*.

Put four of them in a row, and you can add numbers up to 15. Flip the switches and watch how the carry walks to the left.`, { v: "adder" }, "Every place waits for the carry of the one before."),
        scene("The toolbox of the processor", `In the middle of every processor is the *ALU*. It can add, subtract, compare and do logic. A few control wires choose which result comes out.

It's fed by *registers*, a handful of places right beside it.`, { v: "cards", items: [["ADD", "Add two numbers"], ["SUB", "Add the opposite: two's complement"], ["AND, OR, XOR", "Logic, bit by bit"], ["Compare", "Subtract, and look only whether the result is 0 or negative"]] }),
        ask("How does an ALU check whether two numbers are equal?", ["It subtracts them and looks for 0", "It reads them aloud", "It asks the memory", "It can't"], "That's why there is a zero flag, one bit that says: the last result was 0."),
      ], test: [
        ask("1 + 1 in binary is…", ["10", "2", "11", "0"], "Write 0 and carry 1."),
        ask("How many inputs does a full adder have?", ["Three", "Two", "One", "Eight"], "Two digits and the carry from the right."),
        ask("Why are simple long adders slow?", ["The carry has to walk through every place", "They get hot", "They need the internet", "They use decimals"], "Real processors therefore work out the carries in advance."),
        ask("What does ALU stand for?", ["Arithmetic logic unit", "All lines up", "Automatic loading utility", "Analog long unit"], "It does sums and logic."),
        ask("How does a processor work out 9 - 4 with an adder?", ["It adds 9 and -4", "It counts down", "It needs a second machine", "It asks the GPU"], "That's the reason for two's complement."),
      ] },
      { slug: "remember", title: "A wire that remembers", hook: "So far the output forgets as soon as you let go. How can a circuit keep something?", steps: [
        scene("A loop", `Lead the output of a circuit back to its own input. Now it holds itself up: once on, it stays on until somebody switches it off.

Such a loop is a *latch*. It keeps one bit, as long as there's power.`, { v: "wire", actors: [["Set", "power"], ["Loop", "circuit"], ["Out", "eye"]], steps: [[0, 1, "1", "Somebody presses Set for a moment."], [1, 2, "1", "The output goes on."], [1, 1, "1 goes round", "The output feeds its own input."], [0, 1, "0", "Set is let go."], [1, 2, "still 1", "It stays on. The circuit remembers."]] }),
        scene("Everyone on the beat", `Signals need time to travel. If everybody read whenever they liked, some would read old values and some new ones.

So there's a *clock*, a drum beat for the whole chip. On each beat, all memories take their new value together. 3 GHz means three billion beats in a second.`, undefined, "One beat is a clock cycle. At 3 GHz it lasts a third of a nanosecond."),
        ask("What is the clock for?", ["So that all parts change at the same moment", "To show the time", "To cool the chip", "To count users"], "Between two beats, the signals have time to settle."),
        scene("From a bit to a register", `Eight latches side by side hold a byte. 64 hold a whole number in a modern processor. That's a *register*: the fastest memory there is, and there are only a few dozen.

Main memory, or *RAM*, holds billions of bits. It uses a tiny capacitor for each, which leaks. So it has to be refreshed many times a second.`, { v: "cards", items: [["Register", "Inside the processor. Instant, but very few."], ["SRAM", "Latches. Fast and big. Used for caches."], ["DRAM", "Capacitors. Slower, small and cheap. Your 8 GB."], ["SSD", "Keeps its content without power. Much slower."]] }),
        ask("You switch off the computer. What is lost?", ["Registers, caches and RAM", "The SSD", "Everything", "Nothing"], "They need power. Only the SSD or hard disk keeps its content."),
      ], test: [
        ask("How does a circuit remember a bit?", ["Its output feeds its own input", "It writes it on paper", "With a bigger wire", "It can't"], "That loop holds its state."),
        ask("What does 2 GHz mean?", ["Two billion clock beats per second", "Two programs at once", "Two gigabytes", "Two processors"], "Giga is a billion, hertz means per second."),
        ask("Which memory is the fastest?", ["Registers", "RAM", "SSD", "Hard disk"], "They sit right beside the ALU."),
        ask("Why does DRAM have to be refreshed?", ["Its tiny capacitors leak", "It gets bored", "Because of viruses", "It's read-only"], "The D stands for dynamic."),
        ask("Why doesn't a chip use registers for everything?", ["They're large and expensive for each bit", "They're too slow", "They lose data at night", "It does"], "A large memory beside the ALU would also be further away, and so slower."),
      ] },
    ] },
    { name: "The machine comes alive", goal: "Memory, a counter and one small loop: the processor runs your program.", art: "gear", chapters: [
      { slug: "cycle", title: "Fetch, decode, execute", hook: "A processor can do only one thing: the next instruction. It does that a few billion times a second.", steps: [
        scene("Program and data live together", `In 1945, one idea changed everything: keep the *program* in the same memory as the *data*. To give a machine a new job, you no longer need to rewire it. You load other numbers.

Nearly every computer still works like this. It's called the *von Neumann* design.`, { v: "net", nodes: [["c", "Control", "switch", 70, 60], ["a", "ALU", "chip", 70, 170], ["m", "Memory", "database", 196, 115], ["k", "Input", "keyboard", 320, 60], ["s", "Output", "screen", 320, 170]], links: [["c", "a"], ["c", "m"], ["a", "m"], ["k", "m"], ["m", "s"]], zones: [[20, 10, 100, 216, "CPU"]], routes: [{ name: "Fetch an instruction", path: ["m", "c"], say: "Control reads what to do next." }, { name: "Fetch data", path: ["m", "a"], say: "The same memory, but this time it's a number to calculate with." }, { name: "Show the result", path: ["a", "m", "s"], say: "The result goes back to memory, and from there to the screen." }] }),
        scene("The endless loop", `*Fetch*: read the instruction the counter points at. *Decode*: understand it. *Execute*: do it, and move the counter on.

Step through this program. It adds the numbers in places 5 and 6.`, { v: "cpu", program: ["LOAD 5", "ADD 6", "STORE 7", "HALT", "", 12, 30, 0], names: { 5: "first", 6: "second", 7: "sum" } }, "Fetch, decode, execute. Again and again."),
        ask("What does the program counter hold?", ["The place of the next instruction", "The number of programs", "The result", "The time"], "That's how the processor knows where it is."),
        scene("What your code becomes", `A single line of JavaScript turns into several small steps. A *compiler*, or the engine in your browser, does the translating.`, { v: "lines", title: "let sum = first + second", rows: [["LOAD  first", "Copy the first number into the processor"], ["ADD   second", "Add the second one"], ["STORE sum", "Write the result back"]] }),
        ask("Why can't the processor simply add two numbers inside memory here?", ["The ALU works only with what is in its registers", "Memory is too small", "It's forbidden", "It can"], "First load, then calculate, then store. Some processors hide these steps inside one instruction, but they still happen."),
      ], test: [
        ask("What's the right order?", ["Fetch, decode, execute", "Decode, fetch, execute", "Execute, fetch, decode", "Fetch, execute, decode"], "First get it, then understand it, then do it."),
        ask("What's the idea of von Neumann?", ["Program and data are in the same memory", "Every program needs its own computer", "Memory without power", "Two processors"], "Programs became something you can load."),
        ask("What does LOAD 5 do in our small machine?", ["Copies what is in place 5 into A", "Puts the number 5 into A", "Jumps to place 5", "Clears place 5"], "5 is an address here, not the value."),
        ask("After an ordinary instruction, the counter…", ["goes to the next one", "goes back to 0", "stops", "goes to a random place"], "Only jumps set it to another place."),
        ask("What does a compiler do?", ["Translates your code into instructions", "Makes the screen brighter", "Checks your spelling", "Cools the CPU"], "The processor understands only its own small instruction set."),
      ] },
      { slug: "jumps", title: "If, and again", hook: "With only \"the next one\", a computer would be a cooking recipe. The jump makes it a computer.", steps: [
        scene("Go somewhere else", `A *jump* changes the counter. The next instruction is then not the one below, but another one.

A *conditional* jump does it only if something is true, for example if A is 0. That's all an \`if\` is.`, undefined, "if and while are jumps in nicer clothes."),
        scene("A loop, step by step", `This program counts down from 3. In place 1 stands the question: is A already 0? If so, jump to the end. If not, take away 1 and jump back.

Step through it until it stops, and count the rounds.`, { v: "cpu", program: ["LOAD 6", "JZ 4", "SUB 7", "JUMP 1", "HALT", "", 3, 1], names: { 6: "start", 7: "one" } }),
        ask("What would happen if place 6 held a -1?", ["It would never reach 0 that way, and run on and on", "It would stop at once", "It would count up to 3", "It would print an error"], "-1, -2, -3… It only asks whether A is exactly 0. An endless loop."),
        scene("Functions need a way back", `If a function is called from three places, where does it go when it's done? Before the jump, the processor writes down the place to come back to.

These notes lie on a pile, the *stack*. The last one on top is the first one taken.`, { v: "order", items: ["main calls greet", "The place to return to is put on the stack", "The counter jumps to greet", "greet does its work", "The top note is taken from the stack", "The counter jumps back into main"] }),
        ask("A function calls itself without end. What happens?", ["The stack grows until there's no room: stack overflow", "It gets faster", "The computer switches off", "The loop ends by itself"], "Each call puts one more note on the pile."),
      ], test: [
        ask("What does a jump change?", ["The program counter", "The clock", "The memory size", "The ALU"], "After that, the processor goes on reading somewhere else."),
        ask("How is an if made in machine code?", ["With a conditional jump", "With a special memory", "With two processors", "With a longer clock"], "Compare, then jump or don't."),
        ask("What lies on the call stack?", ["Where to go back to, and local values", "All files", "The operating system", "Pictures"], "Last in, first out."),
        ask("Which instruction makes a loop possible?", ["A jump backwards", "ADD", "STORE", "HALT"], "Without it, a program would only run from top to bottom."),
        ask("In our machine, JZ 4 with A = 2 does what?", ["Goes on with the next instruction", "Jumps to place 4", "Stops", "Sets A to 4"], "JZ jumps only if A is 0."),
      ] },
      { slug: "pipeline", title: "The laundry trick", hook: "Why start the second wash only when the first one is dry and folded?", steps: [
        scene("Don't wait", `Washing, drying, folding: three machines. You'd never leave the washing machine empty while the first load is drying.

The processor does the same. While one instruction is being carried out, the next is already being decoded, and the third fetched. That's a *pipeline*.`, { v: "pipe", ways: [{ name: "One after the other", say: "Three instructions need nine beats. Two of the three stations are always idle.", rows: [["1", 0, ["Fetch", "Decode", "Run"]], ["2", 3, ["Fetch", "Decode", "Run"]], ["3", 6, ["Fetch", "Decode", "Run"]]] }, { name: "Overlapping", say: "The same three are done after five beats. With many instructions, one is finished on every beat.", rows: [["1", 0, ["Fetch", "Decode", "Run"]], ["2", 1, ["Fetch", "Decode", "Run"]], ["3", 2, ["Fetch", "Decode", "Run"]]] }] }, "No instruction is faster. More of them are finished."),
        ask("What does a pipeline improve?", ["How many instructions are finished per second", "How long one instruction takes", "The size of memory", "The battery"], "Throughput, not latency. The same two words as on a network."),
        scene("When one needs the other", `Instruction 2 needs the result of 1, and that isn't ready yet. So it has to wait, and a *bubble* goes through the pipeline.

Clever processors pass the result on directly, or do something else in the meantime.`, { v: "pipe", ways: [{ name: "Without a dependency", say: "a = b + c, then d = e + f. They have nothing to do with each other.", rows: [["1", 0, ["Fetch", "Decode", "Run"]], ["2", 1, ["Fetch", "Decode", "Run"]], ["3", 2, ["Fetch", "Decode", "Run"]]] }, { name: "With a dependency", say: "a = b + c, then d = a + 1. Number 2 waits one beat for a, and everyone behind it waits as well.", rows: [["1", 0, ["Fetch", "Decode", "Run"]], ["2", 1, ["Fetch", "Wait", "Decode", "Run"]], ["3", 2, ["Wait", "Fetch", "Decode", "Run"]]] }] }),
        scene("A good guess", `At an \`if\`, the processor doesn't know yet which way it will go. Waiting would cost too much. So it *guesses*, and starts.

Right: nothing is lost. Wrong: throw everything away and begin again, about 15 beats. It's right more than nine times out of ten, because it remembers how it went before.`, { v: "cards", items: [["A loop of 1,000 rounds", "Easy to guess. Wrong only at the end."], ["if (error)", "Easy. Nearly always no."], ["if (value > 50) on random numbers", "Hard. Wrong half of the time."], ["The same, on sorted numbers", "Easy again. First always no, then always yes."]] }, "Branch prediction: guess, and be right most of the time."),
        ask("Why can the same loop be faster over sorted data?", ["The processor guesses the if correctly more often", "Sorted numbers are smaller", "Memory likes order", "It can't be"], "It's a famous question. With random data, the guesses are wrong again and again."),
      ], test: [
        ask("A pipeline with 3 stages, 3 instructions, no waiting. How many beats?", ["5", "9", "3", "6"], "The first needs three, and after that one is finished with each beat."),
        ask("What is a bubble?", ["A beat in which a stage has nothing to do", "A virus", "A kind of memory", "An old file"], "It comes from waiting for a result."),
        ask("What happens after a wrong guess?", ["The work begun is thrown away", "The program crashes", "The result is wrong", "Nothing"], "It costs only time. The result is always right."),
        ask("What is branch prediction about?", ["Which way an if will go", "Which file you'll open", "How warm the chip gets", "The weather"], "So that the pipeline stays full."),
        ask("Why not build a pipeline with 1,000 stages?", ["A wrong guess would waste far too much work", "It would be too short", "There aren't enough instructions", "Nobody has thought of it"], "The longer it is, the more has to be thrown away."),
      ] },
    ] },
    { name: "Why it's fast", goal: "Caches, cores and the line between your program and the hardware.", art: "rocket", chapters: [
      { slug: "memory", title: "The long way to memory", hook: "The processor is a fast cook. The ingredients are in a shop on the other side of town.", steps: [
        scene("If a beat were a second", `A third of a nanosecond means nothing to us. So let's stretch time: one beat of the clock becomes one second.

Now see how long the processor waits for each kind of memory.`, { v: "times", items: [["Register", "0.3 ns", "1 second", 1], ["L1 cache", "1 ns", "3 seconds", 3], ["L2 cache", "4 ns", "13 seconds", 13], ["RAM", "100 ns", "5 and a half minutes", 333], ["SSD", "100 µs", "4 days", 333_333], ["Server in America", "240 ms", "25 years", 800_000_000]] }, "Calculating is cheap. Fetching is expensive."),
        ask("What does a modern processor often spend most of its time on?", ["Waiting for data", "Adding", "Cooling", "Decoding JPEGs"], "That's why caches take up so much room on a chip."),
        scene("Near, but small", `You can have memory that's fast, large or cheap, but not all at once. So a computer has several, one behind the other.

What you need often is kept close. What you need rarely is far away.`, { v: "order", items: ["Registers", "L1 cache", "L2 and L3 cache", "RAM", "SSD", "Another computer"] }, "The closer, the faster and the smaller."),
        scene("Two habits of programs", `Why does it work so well? Because programs have habits.

What you've just used, you'll soon use again: *temporal* locality. What lies beside it, you'll need next: *spatial* locality.`, { v: "cards", items: [["A counter in a loop", "The same place again and again: temporal."], ["Walking through an array", "One after the other: spatial."], ["A linked list", "Each piece lies somewhere else. Bad for both."], ["The code itself", "Both: loops repeat, and instructions lie side by side."]] }),
      ], test: [
        ask("About how much slower is RAM than a register?", ["A few hundred times", "Twice", "The same", "A billion times"], "About 100 ns against a third of one."),
        ask("Why isn't all memory as fast as a cache?", ["It would be far too expensive and large", "Nobody wants it", "It's forbidden", "Fast memory forgets"], "Fast memory takes more transistors for each bit, and distance costs time."),
        ask("You walk through an array from start to end. Which habit is it?", ["Spatial locality", "Temporal locality", "Overflow", "Prediction"], "The neighbours come next."),
        ask("What belongs closest to the processor?", ["What is used most often", "The largest files", "The oldest data", "Pictures"], "Then the long way is needed only rarely."),
        ask("Which is the right order, fastest first?", ["Register, cache, RAM, SSD", "RAM, register, SSD, cache", "SSD, RAM, cache, register", "Cache, register, SSD, RAM"], "Each step is larger, cheaper and slower."),
      ] },
      { slug: "cache", title: "The pantry", hook: "Two loops, the same sum, the same numbers. One is many times faster.", steps: [
        scene("Never fetch just one", `If you go to the shop for one egg, you bring the whole box. The cache does the same. It never fetches one number but a whole *line*, usually 64 bytes.

If what you need is already there, it's a *hit*. If not, it's a *miss*, and you wait.`, undefined, "Hit: it's here. Miss: take the long way."),
        scene("Two ways through one table", `A table of 8 by 8 numbers lies in memory row after row. Our small cache has four lines, with four numbers each.

Walk along the rows, then down the columns. Count the misses.`, { v: "cache" }, "Walk through memory in the order in which it lies there."),
        ask("Why is going down the columns so slow?", ["Each step lands in another line, so the cache never helps", "Columns are longer", "The numbers are larger", "The processor reads only from left to right"], "By the time you come back to a line, it has already been replaced."),
        scene("Where does a line live?", `Our cache has a simple rule: each line of memory has exactly *one* place where it may live. It's quick to look up, but two that share a place keep throwing each other out.

Real caches give each line a choice of several places, often eight.`, { v: "cards", items: [["Direct mapped", "One place for each. Simple, but they fight."], ["8-way", "A choice of eight places. Fewer fights."], ["LRU", "Which one has to go? The one not used for the longest time."]] }),
        scene("The same idea, everywhere", `You've met it before, haven't you? The browser keeps pictures. DNS remembers addresses. A CDN keeps copies in your city. Redis stands in front of the database.

It's always the same: keep what's often needed close by, and know when it's out of date.`, undefined, "A cache is always a bet that you'll need it again."),
      ], test: [
        ask("What is a cache hit?", ["The data is already in the cache", "The cache is broken", "The program has crashed", "The data is wrong"], "So the long way to RAM isn't needed."),
        ask("How much does a cache fetch at a time?", ["A whole line, usually 64 bytes", "One bit", "The whole RAM", "Exactly one number"], "The neighbours will probably be needed as well."),
        ask("for row, for column, or the other way round: which is faster in C or Java?", ["Along the rows, as they lie in memory", "Down the columns", "It makes no difference", "It depends on the weekday"], "The neighbour is then already in the cache."),
        ask("What does LRU throw out?", ["What hasn't been used for the longest time", "The newest", "The largest", "A random one"], "Least recently used."),
        ask("100 accesses, 90 hits of 1 ns, 10 misses of 100 ns. Who takes up the most time?", ["The 10 misses", "The 90 hits", "Both the same", "You can't tell"], "90 ns against 1,000 ns. A few misses decide everything."),
      ] },
      { slug: "cores", title: "Many hands, one boss", hook: "Since about 2005 the clock hardly gets faster. So we get more processors instead.", steps: [
        scene("The wall", `For decades, each new chip had a faster clock. Then it got too hot. Twice the clock needs far more than twice the power.

So makers put several *cores* on a chip. Each is a complete processor. But a program only gets faster if it can share out its work.`),
        scene("What can't be shared", `Nine women can't have a baby in one month. Every job has a part that must be done one after the other.

If a tenth can't be shared, even a thousand cores make it less than ten times faster. That's *Amdahl's law*.`, { v: "lanes", max: 100, unit: "s", lanes: [{ name: "1 core", blocks: [["Alone", 0, 10, 0], ["Can be shared", 10, 90, 1]] }, { name: "3 cores", note: "2.5 times faster", blocks: [["Alone", 0, 10, 0], ["Shared", 10, 30, 1]] }, { name: "9 cores", note: "5 times faster", blocks: [["Alone", 0, 10, 0], ["", 10, 10, 1]] }] }, "The part that can't be shared sets the limit."),
        ask("Half of a job can't be shared. How much faster can it be at most?", ["Twice", "Ten times", "A hundred times", "Not at all"], "Even if the other half took no time, the first half stays."),
        scene("Thousands of small workers", `A CPU has a few very clever cores. A *GPU* has thousands of simple ones that all do the same thing to different data.

Made for colouring the points of a game, it turned out to be perfect for AI. Both are, in the end, multiplying large tables.`, { v: "cards", items: [["Your login code", "CPU. Many different decisions, one after the other."], ["8 million points on a screen", "GPU. The same sum for each."], ["Training a neural network", "GPU. Huge tables multiplied."], ["An operating system", "CPU. Jumps from one thing to the next."]] }),
        scene("Who's in charge?", `Your program may not simply read the disk or other programs' memory. Only the *kernel*, the heart of the operating system, may do that.

If your program needs something, it asks: a *system call*. If a device needs something, it rings: an *interrupt*.`, { v: "wire", actors: [["Program", "app"], ["Kernel", "shield"], ["SSD", "database"]], steps: [[0, 1, "read(notes.txt)", "A system call. Your program asks and goes to sleep."], [1, 2, "Fetch this block", "The kernel checks whether you may, and asks the disk."], [1, 1, "Someone else's turn", "Meanwhile another program runs on this core."], [2, 1, "Done!", "An interrupt. The disk rings."], [1, 0, "Here's your data", "Your program is woken up, as if nothing had happened."]] }),
        ask("One core, but music, browser and editor run at the same time. How?", ["The kernel switches between them many times a second", "Each has a hidden core", "They share one program counter", "They don't, it's a film"], "A few thousandths of a second each. To us it looks like at the same time."),
      ], test: [
        ask("Why did the clock stop getting much faster?", ["Chips became too hot", "Nobody wanted it", "The clocks ran out", "Memory got too fast"], "Power and heat grow much faster than speed."),
        ask("What does Amdahl's law say?", ["The part that can't be shared limits the gain", "Chips double every two years", "More cores always help in the same way", "Caches are useless"], "The doubling of transistors is Moore's law."),
        ask("What suits a GPU best?", ["The same sum on lots of data", "Many ifs one after the other", "Writing files", "Opening a login page"], "Thousands of simple workers, all in step."),
        ask("What is a system call?", ["A program asks the kernel for something", "A call to customer service", "An error in the RAM", "A fast instruction of the ALU"], "Files, network, new programs: all go through the kernel."),
        ask("What is an interrupt?", ["A device tells the processor that something has happened", "A power cut", "The end of a program", "A slow memory"], "A key, a packet, a finished disk. The processor stops briefly and takes care of it."),
      ] },
    ] },
  ],
};
