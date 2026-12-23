import { ask, scene, type Path } from "./types";

export const COA: Path = {
  id: "coa", name: "Computer Architecture", art: "chip", guide: "Chip", line: "Open the machine and build it again",
  about: "It begins with two friends, two roofs and a torch. From there we build a whole computer, one small step after the other. You flip the switches, wire the parts and run the machine yourself. No knowledge needed.",
  levels: [
    { name: "Only on and off", goal: "How two states are enough for numbers, letters and pictures.", art: "blocks", chapters: [
      { slug: "binary", title: "Counting with switches", hook: "The power is out, and all you have is a torch. That's enough to begin.", steps: [
        scene("Two roofs and a torch", `The power is out in the whole neighbourhood. You stand on your roof, and your friend stands on hers, three houses away. Shouting doesn't help. But each of you has a torch.

So you agree: *on* means yes, *off* means no. "Are you coming down?" On. "Now?" Off. You've just sent messages with nothing but light and no light.

A computer does the same. There is nothing more mysterious in it than that, only much more of it, and much faster.`),
        scene("More torches, more to say", `With one torch, there are only two messages. But if you put two torches side by side, there are four: both off, only the left, only the right, both on. You can agree on a meaning for each.

One more torch always doubles it. Guess first, then turn the card.`, { v: "cards", items: [["1 torch", "2 messages: yes or no."], ["2 torches", "4 messages: north, south, east, west."], ["3 torches", "8 messages: enough for the days of the week."], ["8 torches", "256 messages: enough for every letter, digit and sign on your keyboard."]] }, "A few switches and an agreement are enough to say anything."),
        scene("Why only two?", `Why not use the torch more cleverly: ten different brightnesses for the ten digits? Try it in the fog. Was that brightness 6, or 7? But on or off, everybody can see that.

Inside a computer it isn't light but electricity, and that is never quite exact either. So it only asks: is there some, or none? We write *1* for on and *0* for off. One such switch is a *bit*.`, undefined, "Two states, because two are easy to tell apart."),
        scene("Each place is worth double", `Think of money. To pay ₹357, you take three hundreds, five tens and seven ones. Each place is worth ten times the one to its right.

Now imagine a country with other notes: 1, 2, 4, 8, 16, 32, 64 and 128, and you have exactly one of each. Each is worth *twice* the one before. With them you can still pay every amount up to 255.

That's *binary*. A switch that's on means: I use this note. Flip the switches and make the numbers below.`, { v: "bits", targets: [5, 12, 100, 255] }, "Eight bits are a byte: 0 to 255."),
        ask("What is 1010 in our usual numbers?", ["10", "1010", "5", "12"], "The places 8 and 2 are on. 8 + 2 = 10."),
        scene("The quick way to binary", `You want 100. Which is the largest place that fits? 64. That leaves 36. Then 32, and 4 are left. Then 4, and nothing is left.

So 64, 32 and 4 are on: \`01100100\`.`, { v: "order", items: ["Take the largest place that fits: 64", "Switch it on, 36 are left", "The next one that fits: 32", "Switch it on, 4 are left", "Switch on 4, nothing is left", "All the other places stay off"] }),
        scene("Short names for long rows", `Nobody likes to read 32 ones and zeros. So four bits at a time get one sign: 0 to 9, then A to F for 10 to 15. That's *hexadecimal*.

You already know it from CSS colours.`, { v: "cards", items: [["1111", "F, which is 15"], ["1010", "A, which is 10"], ["FF", "1111 1111, which is 255"], ["#FF0000", "Red 255, green 0, blue 0: pure red"]] }, "One hex digit is exactly four bits."),
        scene("Adding, only simpler", "You add as you did at school, from right to left. But you carry as soon as you reach 2, not 10.\n\nThis is 6 + 3.", { v: "lines", title: "6 + 3", rows: [["  0110", "6"], ["+ 0011", "3"], ["  110", "What is carried over. In the second place 1 + 1 makes 10: write 0, carry 1."], ["= 1001", "8 + 1 = 9"]] }),
        scene("How much is a gigabyte?", "People count in thousands. Machines like powers of two, and 1,024 is the one closest to a thousand. So there are two kinds of kilobyte, and they're mixed up all the time.", { v: "cards", items: [["1 KB", "1,000 bytes"], ["1 KiB", "1,024 bytes"], ["1 TB on the box, 931 GB in Windows", "Nobody stole anything. Windows counts in steps of 1,024, but still writes GB."], ["100 Mbps", "Bits, not bytes! Divided by 8, that's 12.5 MB in a second."]] }, "Small b: bits. Large B: bytes. Eight of the one are one of the other."),
        ask("You want to give 1,000 students a number each. How many bits do you need at least?", ["10", "8", "100", "1,000"], "9 bits make 512, too few. 10 bits make 1,024."),
      ], test: [
        ask("How many different values fit into 8 bits?", ["256", "255", "8", "16"], "Two to the power of eight. They run from 0 to 255."),
        ask("What is 6 in binary?", ["110", "101", "011", "111"], "4 and 2 are on, 1 is off."),
        ask("You add one more bit. What happens to the number of values?", ["It doubles", "It grows by one", "It grows by ten", "Nothing"], "Each old value now exists with a 0 and with a 1 in front."),
        ask("Why do computers use two states and not ten?", ["Two are easy to tell apart, even with noise", "Ten would be too colourful", "Because of a law", "Two use no electricity"], "Reliability is the whole reason."),
        ask("What is hex 1F in our usual numbers?", ["31", "15", "16", "115"], "1 times 16, plus F, which is 15."),
      ] },
      { slug: "negative", title: "Less than nothing", hook: "There is no minus sign in a switch. So how does a computer know what -5 is?", steps: [
        scene("The canteen's little book", `You have ₹20 with you, and your lunch costs ₹25. The man at the canteen smiles and writes into his book: *5 to pay*. You now have less than nothing.

On paper, that's easy: you put a small line in front, -5. But the computer has only its switches, on and off. There is no third kind for a minus.

So people had to agree on something again. What they found is so clever that it's been used ever since.`),
        scene("Make the first place negative", `Here's a lovely trick. In eight bits, the first place is worth 128. Let's say it is worth *minus* 128. All the others stay as they are.

Then -1 is \`11111111\`: -128 and 127 more. This is called *two's complement*. Make the numbers below.`, { v: "bits", signed: true, targets: [-1, -128, -5, 127] }, "Eight signed bits: -128 to 127."),
        scene("Flip and add one", `A quick way to the opposite of a number: flip every switch, then add 1.

Why bother? Because now the machine can subtract by adding. 7 - 5 is 7 + (-5), and one adding machine does both.`, { v: "lines", title: "From 5 to -5", rows: [["00000101", "5"], ["11111010", "Every switch flipped"], ["11111011", "Plus 1. That's -5"]] }),
        ask("What's the largest number in 8 signed bits?", ["127", "128", "255", "64"], "The first switch is needed for the minus, so seven are left: 64 + 32 + 16 + 8 + 4 + 2 + 1."),
        scene("When it runs over", `What's 127 + 1 in eight signed bits? The carry flips the first switch, and the result is -128. This is an *overflow*.

It isn't a joke. In 1996 a number that didn't fit into 16 bits caused the Ariane 5 rocket to break up 37 seconds after launch.`, { v: "bits", from: 127, signed: true, targets: [-128] }, "A fixed number of bits can always run out."),
        ask("A Java int holds 2147483647. You add 1. What do you get?", ["-2147483648", "2147483648", "0", "An error message"], "32 signed bits, the same jump as from 127 to -128. Java doesn't warn you."),
        scene("How large may it get?", "Every number type has a fixed number of bits, and so a limit. Guess it, then turn the card.", { v: "cards", items: [["16 bits, signed", "-32,768 to 32,767"], ["32 bits, signed", "About ±2.1 billion. An int in Java, C# or C."], ["64 bits, signed", "About ±9 quintillion. Enough for nearly everything."], ["A number in JavaScript", "Whole numbers are exact up to about 9 quadrillion (2 to the power of 53, minus 1). After that, it skips some."]] }),
        ask("You store the size of files in bytes as a signed 32-bit number. From when does it go wrong?", ["From about 2 GB", "From about 2 MB", "From about 200 GB", "Never"], "The limit is 2,147,483,647, and that's 2 GB in bytes. Old programs really did stumble over this."),
        scene("The other kind", "If a number can never be negative, you can do without the trick. Then all eight places count normally: 0 to 255. That's *unsigned*.\n\nBut careful at the lower end: 0 minus 1 isn't -1 here. All switches turn on, and you get 255.", { v: "bits", from: 0, targets: [255, 128, 1] }, "The same bits, two ways of reading them: 255 or -1."),
      ], test: [
        ask("What's the value of the first bit in 8-bit two's complement?", ["-128", "128", "-1", "It's only a sign"], "It has a place value like the others, only negative."),
        ask("How do you turn 3 into -3?", ["Flip all the bits, then add 1", "Put a 1 in front", "Reverse the order", "Subtract 1"], "00000011, 11111100, 11111101."),
        ask("What's 11111111 as a signed number?", ["-1", "255", "-127", "0"], "-128 + 127 = -1. Without a sign it would be 255."),
        ask("Why is two's complement so practical?", ["One adder can add and subtract", "It saves half of the memory", "It's easier for people to read", "It has no limits"], "Subtracting becomes adding the opposite."),
        ask("What is an overflow?", ["The result needs more bits than there are", "The memory is full of files", "A program with too many lines", "Too much current"], "The bits that don't fit are lost, and the value jumps."),
      ] },
      { slug: "everything", title: "Everything is a number", hook: "A letter, a photo, 0.1. For the machine it's all the same: bits, and an agreement.", steps: [
        scene("The secret code of two friends", `Did you ever have a secret code at school? A is 1, B is 2, C is 3. Then 8 - 9 on a slip of paper means *HI*. For the teacher it's only two numbers. For your friend, who knows the code, it's a greeting.

Your phone is full of such slips. Every message, every photo and every song in it is a long row of numbers, and somebody has agreed on what they mean.`),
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
        scene("And sound?", "A microphone measures the air pressure, 44,100 times in a second. Each measurement is a number with 16 bits. Two ears, so twice.\n\nThat makes about 10 MB a minute. MP3 needs about one, because it leaves out what you'd hardly hear.", undefined, "Measure often enough, and everything becomes a list of numbers."),
        scene("How a file says what it is", "The name `.png` is only a label for people. Many files say in their very first bytes what they really are. Here they are in hex.", { v: "lines", title: "The first bytes", rows: [["89 50 4E 47", "A PNG picture. 50 4E 47 are the letters PNG."], ["FF D8 FF", "A JPEG."], ["25 50 44 46", "The text %PDF."], ["50 4B 03 04", "A ZIP. Word and Excel files begin like this too, because inside they are ZIPs."]] }),
        ask("You rename photo.png to photo.txt. What happens to the picture?", ["Nothing, only the label has changed", "It turns into text", "It's deleted", "It becomes smaller"], "Not a single bit inside has changed. Give it the old name, and it opens again."),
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
        scene("Three rules you already know", `You've been using the rules of this chapter all your life. The bank locker opens only with *both* keys, yours and the bank's. The bell rings if somebody presses the button at the front door *or* the one at the back. And the light in the fridge is on when the door is *not* closed.

Both, one of them, the opposite. That's all the logic a computer has. We only have to teach it to some wires.`),
        scene("A switch without a finger", `The switch on your wall needs a finger. A *transistor* is a switch that is pressed by electricity. So one switch can press the next one, like dominoes.

That's the whole secret. A modern chip has billions of them, each far smaller than a virus.`),
        scene("Three simple rules", `Put a few transistors together and you get a *gate*. Press the inputs A and B, and watch when the lamp goes on.

*AND*: both must be on. *OR*: one is enough. *NOT*: the opposite.`, { v: "gates", only: ["AND", "OR", "NOT"] }, "AND: both. OR: at least one. NOT: the opposite."),
        ask("A washing machine starts if the door is closed and the button is pressed. Which gate?", ["AND", "OR", "NOT", "None"], "Both conditions have to be true."),
        scene("Different, or not both", `*XOR* is on if exactly one input is on: if they're different. You'll need it in a minute, for adding.

*NAND* is AND with the opposite result. It looks boring, but you can build every other gate from it.`, { v: "gates", only: ["XOR", "NAND", "NOR"] }),
        scene("You already use them", `In your code, gates are called operators. The processor does them for 32 or 64 bits at once.`, { v: "cards", items: [["a && b", "AND"], ["a || b", "OR"], ["!a", "NOT"], ["a !== b, for two booleans", "XOR"]] }),
        scene("Write it down as a table", "Two inputs have only four possible cases. So you can write down everything a gate will ever do. That's a *truth table*.", { v: "lines", title: "A B | AND OR XOR", rows: [["0 0 |  0   0   0", "Nothing pressed, nothing on."], ["0 1 |  0   1   1", "One is enough for OR and XOR."], ["1 0 |  0   1   1", "The other way round, the same."], ["1 1 |  1   1   0", "Both: AND is on, and XOR goes off."]] }, "n inputs have 2 to the power of n cases."),
        ask("A circuit has three inputs. How many lines does its truth table have?", ["8", "3", "6", "9"], "Each further input doubles the cases: 2, 4, 8."),
        scene("Build one out of others", "You have no XOR, only AND, OR and NOT. No problem. Say it in words first: one of the two, but not both.\n\nThat's `(A OR B) AND NOT (A AND B)`. In this way, chips are put together out of very few parts.", { v: "order", items: ["Say it in words: one of them, but not both", "One of them: A OR B", "Both: A AND B", "Not both: NOT (A AND B)", "Join the two with AND"] }),
        ask("Which of these is the same as !(a && b)?", ["!a || !b", "!a && !b", "a || b", "a && !b"], "Not both means: at least one isn't. This rule is called De Morgan's law, and you'll need it whenever an if gets too long."),
      ], test: [
        ask("When is the output of AND on?", ["Only if both inputs are on", "If one input is on", "If both are off", "Always"], "One is off? Then the output is off."),
        ask("What does XOR give for 1 and 1?", ["0", "1", "2", "It's broken"], "XOR asks: are they different? They aren't."),
        ask("What makes NAND special?", ["Every other gate can be built from it", "It needs no electricity", "It has three outputs", "It's the biggest one"], "NOR can do that too."),
        ask("Two light switches for one lamp: each one changes the light. Which gate?", ["XOR", "AND", "OR", "NAND"], "Whichever you flip, the result changes."),
        ask("What is a transistor in a computer?", ["A switch worked by electricity", "A small battery", "A kind of memory card", "A wire"], "Because one can switch the next, they can be put together to make logic."),
      ] },
      { slug: "adder", title: "A machine that adds", hook: "You learned it at school: write one digit, carry the other. Now teach it to some wires.", steps: [
        scene("The bill on the paper bag", `The vegetable seller adds up your bill on a paper bag, faster than you can take out your phone. 7 and 5 is 12: he writes the 2 and carries the 1. Then the next column.

He isn't thinking about large numbers at all. He only knows a few small sums and one rule: what's too much goes one place to the left.

A small rule, repeated for every column. That's something even wires can do.`),
        scene("One plus one", `Add two bits. 0 + 0 is 0, and 0 + 1 is 1. But 1 + 1 is 2, in binary \`10\`: write 0, carry 1.

Look closely. The digit you write is an *XOR*, and the carry is an *AND*. Two gates can add.`, { v: "cards", items: [["0 + 0", "write 0, carry 0"], ["0 + 1", "write 1, carry 0"], ["1 + 0", "write 1, carry 0"], ["1 + 1", "write 0, carry 1"]] }, "Sum: XOR. Carry: AND."),
        ask("Which gate gives the carry of two bits?", ["AND", "XOR", "OR", "NOT"], "There is something to carry only if both are 1."),
        scene("And now with a carry from the right", `From the second place on, there are three bits: two digits and what was carried over. That box is a *full adder*.

Put four of them in a row, and you can add numbers up to 15. Flip the switches and watch how the carry walks to the left.`, { v: "adder" }, "Every place waits for the carry of the one before."),
        scene("The toolbox of the processor", `In the middle of every processor is the *ALU*. It can add, subtract, compare and do logic. A few control wires choose which result comes out.

It's fed by *registers*, a handful of places right beside it.`, { v: "cards", items: [["ADD", "Add two numbers"], ["SUB", "Add the opposite: two's complement"], ["AND, OR, XOR", "Logic, bit by bit"], ["Compare", "Subtract, and look only whether the result is 0 or negative"]] }),
        ask("How does an ALU check whether two numbers are equal?", ["It subtracts them and looks for 0", "It reads them aloud", "It asks the memory", "It can't"], "That's why there is a zero flag, one bit that says: the last result was 0."),
        scene("Multiplying is only adding", "How do you multiply with switches? As at school, only easier: you take the number either once or not at all.\n\nHere is 5 times 3.", { v: "lines", title: "101 x 11", rows: [["    101", "5 times the last 1."], ["+  1010", "5 times the next 1, moved one place to the left."], ["= 1111", "15. Nothing but moving and adding."]] }),
        scene("Moving the switches", "Move all bits one place to the left, and the number doubles. One to the right, and it's halved. It costs the processor next to nothing.", { v: "cards", items: [["5 << 1", "10. 101 becomes 1010."], ["5 << 3", "40. Doubled three times."], ["13 >> 1", "6. The last bit falls off, so it's rounded down."], ["n & 1", "Only the last bit: 1 for odd numbers, 0 for even ones."]] }, "Left doubles, right halves."),
        ask("What is 7 << 2?", ["28", "14", "9", "72"], "Doubled twice: 14, then 28."),
      ], test: [
        ask("1 + 1 in binary is…", ["10", "2", "11", "0"], "Write 0 and carry 1."),
        ask("How many inputs does a full adder have?", ["Three", "Two", "One", "Eight"], "Two digits and the carry from the right."),
        ask("Why are simple long adders slow?", ["The carry has to walk through every place", "They get hot", "They need the internet", "They use decimals"], "Real processors therefore work out the carries in advance."),
        ask("What does ALU stand for?", ["Arithmetic logic unit", "All lines up", "Automatic loading utility", "Analog long unit"], "It does sums and logic."),
        ask("How does a processor work out 9 - 4 with an adder?", ["It adds 9 and -4", "It counts down", "It needs a second machine", "It asks the GPU"], "That's the reason for two's complement."),
      ] },
      { slug: "remember", title: "A wire that remembers", hook: "So far the output forgets as soon as you let go. How can a circuit keep something?", steps: [
        scene("The bell and the light", `Press the doorbell, and it rings. Let go, and it's silent. It has forgotten you at once. Now press the light switch, and go away. The light is still on when you come back.

The bell only *reacts*. The light switch *remembers* what the last person did.

All our circuits so far are like the bell. To build a computer, we need one like the light switch, but without a finger.`),
        scene("A loop", `Two friends lean against each other, back to back. Each keeps the other from falling, and so they can stand like that for a long time. A circuit can hold itself up too: lead its output back to its own input. Once on, it stays on until somebody switches it off.

Such a loop is a *latch*. It keeps one bit, as long as there's power.`, { v: "wire", actors: [["Set", "power"], ["Loop", "circuit"], ["Out", "eye"]], steps: [[0, 1, "1", "Somebody presses Set for a moment."], [1, 2, "1", "The output goes on."], [1, 1, "1 goes round", "The output feeds its own input."], [0, 1, "0", "Set is let go."], [1, 2, "still 1", "It stays on. The circuit remembers."]] }),
        scene("Everyone on the beat", `Signals need time to travel. If everybody read whenever they liked, some would read old values and some new ones.

So there's a *clock*, a drum beat for the whole chip. On each beat, all memories take their new value together. 3 GHz means three billion beats in a second.`, undefined, "One beat is a clock cycle. At 3 GHz it lasts a third of a nanosecond."),
        ask("What is the clock for?", ["So that all parts change at the same moment", "To show the time", "To cool the chip", "To count users"], "Between two beats, the signals have time to settle."),
        scene("From a bit to a register", `Eight latches side by side hold a byte. 64 hold a whole number in a modern processor. That's a *register*: the fastest memory there is, and there are only a few dozen.

Main memory, or *RAM*, holds billions of bits. It uses a tiny capacitor for each, which leaks. So it has to be refreshed many times a second.`, { v: "cards", items: [["Register", "Inside the processor. Instant, but very few."], ["SRAM", "Latches. Fast and big. Used for caches."], ["DRAM", "Capacitors. Slower, small and cheap. Your 8 GB."], ["SSD", "Keeps its content without power. Much slower."]] }),
        ask("You switch off the computer. What is lost?", ["Registers, caches and RAM", "The SSD", "Everything", "Nothing"], "They need power. Only the SSD or hard disk keeps its content."),
        scene("Find one byte among billions", "Each byte in memory has a number, its *address*. A *decoder* takes the address and wakes up exactly one line.\n\nEach further wire for the address doubles what you can reach.", { v: "cards", items: [["3 wires", "8 places"], ["10 wires", "1,024 places"], ["16 wires", "65,536 places. The home computers of the 1980s had that: 64 KB."], ["32 wires", "About 4.3 billion places, so 4 GB"]] }),
        ask("Why could old 32-bit systems usually use no more than 4 GB of RAM?", ["There are only so many addresses with 32 bits", "More RAM was forbidden", "The fans were too weak", "RAM was slower then"], "Each byte needs a number of its own. With 32 bits they run out at 4 GB. That's one reason why we use 64 today."),
        scene("And with the power off?", "Flash, as in an SSD or a USB stick, locks electrons into a tiny box with insulation all round. They stay there for years, even without power.\n\nBut each time it's written to, the insulation suffers a little. So an SSD spreads its writing over all its cells.", undefined, "RAM forgets without power. Flash remembers, but wears out."),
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
        scene("The cook who can't think", `Imagine a cook who knows nothing about food, but follows a recipe exactly. He keeps a finger on the line. He reads it: *chop the onion*. He understands it, does it, and moves his finger one line down. Then the next.

He never asks why. He never skips a line. And he does it three billion times in a second.

That's the processor in your phone. Everything that looks clever about it is in the recipe, and people write the recipes.`),
        scene("Program and data live together", `Our cook has the recipe and the ingredients in the same cupboard. For computers that was a new idea in 1945, and it changed everything: keep the *program*, the recipe, in the same memory as the *data*, the ingredients. To give a machine a new job, you no longer need to rewire it. You load other numbers.

Nearly every computer still works like this. It's called the *von Neumann* design.`, { v: "net", nodes: [["c", "Control", "switch", 70, 60], ["a", "ALU", "chip", 70, 170], ["m", "Memory", "database", 196, 115], ["k", "Input", "keyboard", 320, 60], ["s", "Output", "screen", 320, 170]], links: [["c", "a"], ["c", "m"], ["a", "m"], ["k", "m"], ["m", "s"]], zones: [[20, 10, 100, 216, "CPU"]], routes: [{ name: "Fetch an instruction", path: ["m", "c"], say: "Control reads what to do next." }, { name: "Fetch data", path: ["m", "a"], say: "The same memory, but this time it's a number to calculate with." }, { name: "Show the result", path: ["a", "m", "s"], say: "The result goes back to memory, and from there to the screen." }] }),
        scene("The endless loop", `The finger on the recipe is called the *program counter*. It holds the number of the next line.

*Fetch*: read the instruction the counter points at. *Decode*: understand it. *Execute*: do it, and move the counter on.

Step through this program. It adds the numbers in places 5 and 6.`, { v: "cpu", program: ["LOAD 5", "ADD 6", "STORE 7", "HALT", "", 12, 30, 0], names: { 5: "first", 6: "second", 7: "sum" } }, "Fetch, decode, execute. Again and again."),
        ask("What does the program counter hold?", ["The place of the next instruction", "The number of programs", "The result", "The time"], "That's how the processor knows where it is."),
        scene("What your code becomes", `A single line of JavaScript turns into several small steps. A *compiler*, or the engine in your browser, does the translating.`, { v: "lines", title: "let sum = first + second", rows: [["LOAD  first", "Copy the first number into the processor"], ["ADD   second", "Add the second one"], ["STORE sum", "Write the result back"]] }),
        ask("Why can't the processor simply add two numbers inside memory here?", ["The ALU works only with what is in its registers", "Memory is too small", "It's forbidden", "It can"], "First load, then calculate, then store. Some processors hide these steps inside one instruction, but they still happen."),
        scene("Predict it first", "Here's another program. Don't press anything yet. Read it and say out loud what will be in place 7 at the end. Then step through it and see.", { v: "cpu", program: ["LOAD 5", "SUB 6", "STORE 7", "HALT", "", 50, 8, 0], names: { 5: "price", 6: "discount", 7: "to pay" } }),
        ask("You swap the numbers in places 5 and 6. What's in place 7 at the end?", ["-42", "42", "58", "0"], "8 - 50 is -42. The program stayed the same, only the data changed."),
        scene("The first second", "When you press the power button, memory is empty. So where does the first instruction come from? From a chip that remembers without power. After that, each one fetches the next.", { v: "order", items: ["The power is steady", "The processor begins at a fixed address", "The firmware (UEFI) checks the parts", "It loads the boot loader from the disk", "The boot loader loads the kernel", "The kernel starts the programs", "You see the login screen"] }, "Each stage only has to know how to start the next one."),
        ask("Program and data lie in the same memory. What danger comes with that?", ["An attacker may get their data run as instructions", "The program takes up no space", "Numbers turn into letters", "The processor gets too hot"], "To the processor both are only bits. So today, memory is marked: this may be run, and that may only be read."),
      ], test: [
        ask("What's the right order?", ["Fetch, decode, execute", "Decode, fetch, execute", "Execute, fetch, decode", "Fetch, execute, decode"], "First get it, then understand it, then do it."),
        ask("What's the idea of von Neumann?", ["Program and data are in the same memory", "Every program needs its own computer", "Memory without power", "Two processors"], "Programs became something you can load."),
        ask("What does LOAD 5 do in our small machine?", ["Copies what is in place 5 into A", "Puts the number 5 into A", "Jumps to place 5", "Clears place 5"], "5 is an address here, not the value."),
        ask("After an ordinary instruction, the counter…", ["goes to the next one", "goes back to 0", "stops", "goes to a random place"], "Only jumps set it to another place."),
        ask("What does a compiler do?", ["Translates your code into instructions", "Makes the screen brighter", "Checks your spelling", "Cools the CPU"], "The processor understands only its own small instruction set."),
      ] },
      { slug: "jumps", title: "If, and again", hook: "With only \"the next one\", a computer would be a cooking recipe. The jump makes it a computer.", steps: [
        scene("Until the milk boils", `"Stir the milk. Is it boiling? If not, stir again. If yes, turn off the gas." You understand that at once. But look at what's happening: you don't read this recipe from top to bottom. You go *back* a line, again and again, until something is true.

Our cook with the finger can only move it down so far. He would stir once and leave the kitchen. So we have to allow him one more thing: to put his finger on another line.`),
        scene("Go somewhere else", `A *jump* puts the finger, the counter, on another line. The next instruction is then not the one below, but another one.

A *conditional* jump does it only if something is true, for example if A is 0. That's all an \`if\` is.`, undefined, "if and while are jumps in nicer clothes."),
        scene("A loop, step by step", `This program counts down from 3. In place 1 stands the question: is A already 0? If so, jump to the end. If not, take away 1 and jump back.

Step through it until it stops, and count the rounds.`, { v: "cpu", program: ["LOAD 6", "JZ 4", "SUB 7", "JUMP 1", "HALT", "", 3, 1], names: { 6: "start", 7: "one" } }),
        ask("What would happen if place 6 held a -1?", ["It would never reach 0 that way, and run on and on", "It would stop at once", "It would count up to 3", "It would print an error"], "-1, -2, -3… It only asks whether A is exactly 0. An endless loop."),
        scene("Functions need a way back", `If a function is called from three places, where does it go when it's done? Before the jump, the processor writes down the place to come back to.

These notes lie on a pile, the *stack*. The last one on top is the first one taken.`, { v: "order", items: ["main calls greet", "The place to return to is put on the stack", "The counter jumps to greet", "greet does its work", "The top note is taken from the stack", "The counter jumps back into main"] }),
        ask("A function calls itself without end. What happens?", ["The stack grows until there's no room: stack overflow", "It gets faster", "The computer switches off", "The loop ends by itself"], "Each call puts one more note on the pile."),
        scene("If, else, in machine words", "How does an `else` work, if there are only jumps? One way is jumped over, and at the end of the other you jump past it.", { v: "lines", title: "if (age >= 18) adult() else child()", rows: [["CMP age, 18", "Compare. Inside, it's a subtraction."], ["JL 5", "Less? Then go on at line 5."], ["CALL adult", "We only get here if it wasn't less."], ["JMP 6", "Jump over the else."], ["CALL child", "Line 5: the else."], ["...", "Line 6: both ways meet again here."]] }, "Every if has a jump over something."),
        ask("What would happen if the JMP 6 were missing?", ["An adult would get adult() and then child() as well", "Nothing would run", "Only child() would run", "It would be an endless loop"], "The processor simply goes on with the next line. It doesn't know that an else begins there."),
        scene("Look at the pile", "`factorial(3)` calls `factorial(2)`, and that one calls `factorial(1)`. Each is waiting for the one above it. This is what the stack looks like at the highest point.", { v: "lines", title: "The stack, top first", rows: [["factorial(1)   n = 1", "Knows the answer at once: 1. It's taken off."], ["factorial(2)   n = 2", "Was waiting. Works out 2 x 1 = 2."], ["factorial(3)   n = 3", "Was waiting. Works out 3 x 2 = 6."], ["main", "Gets the 6."]] }, "Each call has its own n. That's why they don't get in each other's way."),
      ], test: [
        ask("What does a jump change?", ["The program counter", "The clock", "The memory size", "The ALU"], "After that, the processor goes on reading somewhere else."),
        ask("How is an if made in machine code?", ["With a conditional jump", "With a special memory", "With two processors", "With a longer clock"], "Compare, then jump or don't."),
        ask("What lies on the call stack?", ["Where to go back to, and local values", "All files", "The operating system", "Pictures"], "Last in, first out."),
        ask("Which instruction makes a loop possible?", ["A jump backwards", "ADD", "STORE", "HALT"], "Without it, a program would only run from top to bottom."),
        ask("In our machine, JZ 4 with A = 2 does what?", ["Goes on with the next instruction", "Jumps to place 4", "Stops", "Sets A to 4"], "JZ jumps only if A is 0."),
      ] },
      { slug: "pipeline", title: "The laundry trick", hook: "Why start the second wash only when the first one is dry and folded?", steps: [
        scene("Sunday, three bags of clothes", `Three bags of dirty clothes, and only this one day. Each has to be washed, dried and folded, and each step takes an hour.

You could finish the first bag completely, then begin the second, then the third. That's nine hours, and your Sunday is gone.

Or you look at the washing machine: after one hour it's already free again. When would you put in the second bag?`),
        scene("Don't wait", `Washing, drying, folding: three machines. You'd never leave the washing machine empty while the first load is drying.

The processor does the same. While one instruction is being carried out, the next is already being decoded, and the third fetched. That's a *pipeline*.`, { v: "pipe", ways: [{ name: "One after the other", say: "Three instructions need nine beats. Two of the three stations are always idle.", rows: [["1", 0, ["Fetch", "Decode", "Run"]], ["2", 3, ["Fetch", "Decode", "Run"]], ["3", 6, ["Fetch", "Decode", "Run"]]] }, { name: "Overlapping", say: "The same three are done after five beats. With many instructions, one is finished on every beat.", rows: [["1", 0, ["Fetch", "Decode", "Run"]], ["2", 1, ["Fetch", "Decode", "Run"]], ["3", 2, ["Fetch", "Decode", "Run"]]] }] }, "No instruction is faster. More of them are finished."),
        ask("What does a pipeline improve?", ["How many instructions are finished per second", "How long one instruction takes", "The size of memory", "The battery"], "Throughput, not latency. The same two words as on a network."),
        scene("When one needs the other", `Instruction 2 needs the result of 1, and that isn't ready yet. So it has to wait, and a *bubble* goes through the pipeline.

Clever processors pass the result on directly, or do something else in the meantime.`, { v: "pipe", ways: [{ name: "Without a dependency", say: "a = b + c, then d = e + f. They have nothing to do with each other.", rows: [["1", 0, ["Fetch", "Decode", "Run"]], ["2", 1, ["Fetch", "Decode", "Run"]], ["3", 2, ["Fetch", "Decode", "Run"]]] }, { name: "With a dependency", say: "a = b + c, then d = a + 1. Number 2 waits one beat for a, and everyone behind it waits as well.", rows: [["1", 0, ["Fetch", "Decode", "Run"]], ["2", 1, ["Fetch", "Wait", "Decode", "Run"]], ["3", 2, ["Wait", "Fetch", "Decode", "Run"]]] }] }),
        scene("A good guess", `At an \`if\`, the processor doesn't know yet which way it will go. Waiting would cost too much. So it *guesses*, and starts.

Right: nothing is lost. Wrong: throw everything away and begin again, about 15 beats. It's right more than nine times out of ten, because it remembers how it went before.`, { v: "cards", items: [["A loop of 1,000 rounds", "Easy to guess. Wrong only at the end."], ["if (error)", "Easy. Nearly always no."], ["if (value > 50) on random numbers", "Hard. Wrong half of the time."], ["The same, on sorted numbers", "Easy again. First always no, then always yes."]] }, "Branch prediction: guess, and be right most of the time."),
        ask("Why can the same loop be faster over sorted data?", ["The processor guesses the if correctly more often", "Sorted numbers are smaller", "Memory likes order", "It can't be"], "It's a famous question. With random data, the guesses are wrong again and again."),
        scene("Is 4 GHz faster than 3?", "Not necessarily. How long a program takes depends on three things: how many instructions it has, how many are finished per beat, and how fast the beats come.", { v: "lines", title: "12 billion instructions", rows: [["Chip A: 4 GHz, 1 per beat", "4 billion in a second. It takes 3 seconds."], ["Chip B: 3 GHz, 2 per beat", "6 billion in a second. It takes 2 seconds."]] }, "Beats per second alone say little."),
        ask("A chip has 2 GHz and finishes 3 instructions per beat. How many is that in a second?", ["6 billion", "2 billion", "5 billion", "3 billion"], "2 billion beats, 3 each time."),
        scene("Several lines, and out of order", "Modern cores have more than one laundry line. They look hundreds of instructions ahead, and do first whatever is ready. At the end, the results are put back in the right order.", { v: "cards", items: [["a = b + c   and   d = e + f", "Neither needs the other: both at the same time."], ["a = b + c   and   d = a + f", "The second needs a, so it has to wait."], ["A slow read from memory", "Meanwhile the core does other things that don't need it."]] }),
        scene("When guessing gives something away", "In 2018, researchers found a hole in nearly all processors: *Spectre*. If the guess is wrong, the results are thrown away. But the data it fetched is still in the cache.\n\nBy measuring what's fast now, one can find out things that should have been secret. So a trick for speed became a problem of security.", undefined, "Thrown away isn't the same as never happened."),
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
        scene("Where is the salt?", `You're cooking. The salt is right beside the stove: one second. The rice is in the cupboard: ten seconds. The big sack of flour is in the store room: a minute. And if there's no oil in the house, you have to go to the shop.

Nobody keeps the whole shop beside the stove. There's no room. You keep near you what you need all the time.

A computer is a kitchen like that. And its cook is so fast that even the cupboard feels far away.`),
        scene("If a beat were a second", `A third of a nanosecond means nothing to us. So let's stretch time: one beat of the clock becomes one second.

Now see how long the processor waits for each kind of memory.`, { v: "times", items: [["Register", "0.3 ns", "1 second", 1], ["L1 cache", "1 ns", "3 seconds", 3], ["L2 cache", "4 ns", "13 seconds", 13], ["RAM", "100 ns", "5 and a half minutes", 333], ["SSD", "100 µs", "4 days", 333_333], ["Server in America", "240 ms", "25 years", 800_000_000]] }, "Calculating is cheap. Fetching is expensive."),
        ask("What does a modern processor often spend most of its time on?", ["Waiting for data", "Adding", "Cooling", "Decoding JPEGs"], "That's why caches take up so much room on a chip."),
        scene("Near, but small", `You can have memory that's fast, large or cheap, but not all at once. So a computer has several, one behind the other.

What you need often is kept close. What you need rarely is far away.`, { v: "order", items: ["Registers", "L1 cache", "L2 and L3 cache", "RAM", "SSD", "Another computer"] }, "The closer, the faster and the smaller."),
        scene("Two habits of programs", `Why does it work so well? Because programs have habits.

What you've just used, you'll soon use again: *temporal* locality. What lies beside it, you'll need next: *spatial* locality.`, { v: "cards", items: [["A counter in a loop", "The same place again and again: temporal."], ["Walking through an array", "One after the other: spatial."], ["A linked list", "Each piece lies somewhere else. Bad for both."], ["The code itself", "Both: loops repeat, and instructions lie side by side."]] }),
        scene("Everybody has the whole memory", "Each program believes that all the memory belongs to it alone. In truth, the processor translates every address on the way, in pieces of usually 4 KB. This is *virtual memory*.", { v: "cards", items: [["Page", "One piece of memory, usually 4 KB."], ["Page table", "The list: your page 7 is really in place 4,211."], ["Two programs, the same address", "No problem. They have different lists, so they can't see each other's data."], ["Page fault", "The page isn't in RAM right now. The kernel fetches it, and the program waits."]] }, "The address in your program isn't the one on the chip."),
        ask("Your laptop has 8 GB, forty tabs are open, and suddenly everything crawls. What's happening?", ["Pages are being moved between RAM and the disk all the time", "The processor has lost its clock", "The browser has deleted the cache", "The screen is too large"], "RAM is full, so pages are moved out to the disk and back. That's called swapping, and even an SSD is about a thousand times slower."),
      ], test: [
        ask("About how much slower is RAM than a register?", ["A few hundred times", "Twice", "The same", "A billion times"], "About 100 ns against a third of one."),
        ask("Why isn't all memory as fast as a cache?", ["It would be far too expensive and large", "Nobody wants it", "It's forbidden", "Fast memory forgets"], "Fast memory takes more transistors for each bit, and distance costs time."),
        ask("You walk through an array from start to end. Which habit is it?", ["Spatial locality", "Temporal locality", "Overflow", "Prediction"], "The neighbours come next."),
        ask("What belongs closest to the processor?", ["What is used most often", "The largest files", "The oldest data", "Pictures"], "Then the long way is needed only rarely."),
        ask("Which is the right order, fastest first?", ["Register, cache, RAM, SSD", "RAM, register, SSD, cache", "SSD, RAM, cache, register", "Cache, register, SSD, RAM"], "Each step is larger, cheaper and slower."),
      ] },
      { slug: "cache", title: "The pantry", hook: "Two loops, the same sum, the same numbers. One is many times faster.", steps: [
        scene("One onion at a time", `Your little brother should bring ten onions from the store room. He brings one, and goes again. And again. Ten walks for ten onions.

You'd have taken the whole basket the first time. Not because you needed them all at that moment, but because you knew: whoever takes one onion soon needs the next.

The memory right beside the processor thinks like you. It's called a *cache*, and it's the pantry of the machine.`),
        scene("Never fetch just one", `If you go to the shop for one egg, you bring the whole box. The cache does the same. It never fetches one number but a whole *line*, usually 64 bytes.

If what you need is already there, it's a *hit*. If not, it's a *miss*, and you wait.`, undefined, "Hit: it's here. Miss: take the long way."),
        scene("Two ways through one table", `A table of 8 by 8 numbers lies in memory row after row. Our small cache has four lines, with four numbers each.

Walk along the rows, then down the columns. Count the misses.`, { v: "cache" }, "Walk through memory in the order in which it lies there."),
        ask("Why is going down the columns so slow?", ["Each step lands in another line, so the cache never helps", "Columns are longer", "The numbers are larger", "The processor reads only from left to right"], "By the time you come back to a line, it has already been replaced."),
        scene("Where does a line live?", `Our cache has a simple rule: each line of memory has exactly *one* place where it may live. It's quick to look up, but two that share a place keep throwing each other out.

Real caches give each line a choice of several places, often eight.`, { v: "cards", items: [["Direct mapped", "One place for each. Simple, but they fight."], ["8-way", "A choice of eight places. Fewer fights."], ["LRU", "Which one has to go? The one not used for the longest time."]] }),
        scene("A few misses cost a lot", "Finding something in the cache takes 1 ns. If it's missing, 100 more are added. What does one access cost on average?", { v: "lines", title: "Hits and the average", rows: [["90%    1 + 0.10 x 100 = 11 ns", "Sounds good, but it's eleven times slower than a hit."], ["95%    1 + 0.05 x 100 =  6 ns", "Five points better, and nearly twice as fast."], ["99%    1 + 0.01 x 100 =  2 ns", "And three times as fast again."]] }, "Look at the misses, not at the hits."),
        ask("The hit rate goes up from 98% to 99%. What happens to the number of misses?", ["It's halved", "It falls by 1%", "It stays the same", "It doubles"], "From 2 in a hundred to 1 in a hundred. That's why the last few percent are worth so much."),
        scene("Two cooks, one pantry", "Each core has its own small cache. If core 1 changes a number, core 2 must not go on using its old copy. So the caches tell each other: your copy is no longer valid.\n\nIf two cores keep writing to the *same line*, it travels back and forth, and both are slow, even if they need different numbers in it.", undefined, "Sharing is expensive, even between neighbours."),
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
        scene("A kitchen for a wedding", `Four hundred guests, one cook: impossible. So you hire four. One chops, one fries, one makes the rotis, one the sweets. It goes much faster.

But the big pot of dal needs an hour on the fire. With four cooks, it still needs an hour. And two of them have just reached for the same knife. Somebody has to say who may take it.

A chip with several processors has exactly these problems.`),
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
        scene("Two hands on one number", "A counter is at 5. Two cores want to add 1 at the same moment. It should be 7 afterwards. Watch closely.", { v: "wire", actors: [["Core 1", "chip"], ["Memory", "database"], ["Core 2", "chip"]], steps: [[1, 0, "5", "Core 1 reads."], [1, 2, "5", "Core 2 reads too, before 1 has written."], [0, 0, "5 + 1 = 6", "Each works in its own register."], [0, 1, "6", "Core 1 writes."], [2, 1, "6", "Core 2 writes as well. One of the two has been lost."]] }, "Read, add, write are three steps. Somebody can always get in between."),
        ask("How do you prevent that?", ["With a lock or an atomic instruction, so only one is at it at a time", "With a faster clock", "With more cores", "By adding 2 each time"], "The three steps must become one that nobody can interrupt. The mistake is called a race condition."),
        scene("Process or thread?", "Both are ways of doing several things at once. The difference is what they share.", { v: "cards", items: [["Process", "A program with its own memory. If it crashes, the others live on."], ["Thread", "Several workers in the same memory. Quick to talk to each other, but they can get in each other's way."], ["Each tab in Chrome", "Mostly its own process. So one bad page doesn't take everything down."], ["A Node server", "One main thread for your code. That's why one long calculation makes everyone wait."]] }),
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
