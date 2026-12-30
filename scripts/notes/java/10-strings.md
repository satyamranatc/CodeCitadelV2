# Strings
> Working with text: the methods you need every day, why a String never changes, what the string pool is, == against equals, and StringBuilder for building long text.
part: Text and lists
---
A stone inscription at an old temple. If the king didn't like a word, nobody rubbed it out. They carved a new stone. A piece of chalk on a slate is different: wipe, change, wipe again.

In Java, a `String` is the stone. `StringBuilder` is the slate. Once you've got this picture, the whole chapter is easy.

## Text is a row of letters
```run
String city = "INDORE";

System.out.println(city.length());
System.out.println(city.charAt(0));
System.out.println(city.charAt(city.length() - 1));
System.out.println(city.indexOf("D"));
System.out.println(city.substring(0, 3));
System.out.println(city.substring(3));
```

@art cells
{"items":[{"name":"\"INDORE\"","cells":["I","N","D","O","R","E"],"hot":[0,1,2],"note":"substring(0, 3) takes 0, 1 and 2. The end isn't included"}]}
The same counting as with arrays: from 0 to length() - 1.
@end

### The ones you'll use every day
| Method | Example | Gives |
|---|---|---|
| `toUpperCase()`, `toLowerCase()` | `"Hi".toUpperCase()` | `"HI"` |
| `strip()` | `"  hi ".strip()` | `"hi"` |
| `replace(a, b)` | `"a-b".replace("-", " ")` | `"a b"` |
| `contains(x)` | `"mango".contains("go")` | `true` |
| `startsWith(x)`, `endsWith(x)` | `"cv.pdf".endsWith(".pdf")` | `true` |
| `indexOf(x)` | `"mango".indexOf("z")` | `-1`, not there |
| `split(x)` | `"a,b,c".split(",")` | an array with 3 texts |
| `isEmpty()`, `isBlank()` | `"  ".isBlank()` | `true` |
| `repeat(n)` | `"ab".repeat(3)` | `"ababab"` |
| `equalsIgnoreCase(x)` | `"YES".equalsIgnoreCase("yes")` | `true` |

And joining goes the other way: `String.join(", ", names)`.

```run
String line = " Asha Sharma , Indore,  92 ";
String[] parts = line.split(",");

String name = parts[0].strip();
int marks = Integer.parseInt(parts[2].strip());
System.out.println(name + " from " + parts[1].strip() + " has " + marks);
System.out.println(name.split(" ")[0].toLowerCase());
```

## A String never changes
```run
String name = "asha";
name.toUpperCase();
System.out.println(name);

name = name.toUpperCase();
System.out.println(name);
```

The first `toUpperCase()` did its work. It made a **new** text, `"ASHA"`, and nobody took it. The old stone stayed as it was. You have to catch what comes back.

That's called **immutable**: unchangeable. It sounds like a weakness, and it's the opposite:

- Two parts of a program can share one text, and neither can spoil it for the other.
- Passwords, file names and web addresses can't be changed behind your back after they were checked.
- Java can keep each text once and give it to everybody. That brings us to the pool.

## The string pool
Texts you write in quotes go to a special place, the **string pool**. If the same text is there already, you get that one again.

```run
String a = "chai";
String b = "chai";
String c = new String("chai");

System.out.println(a == b);
System.out.println(a == c);
System.out.println(a.equals(c));
```

@art heap
{"stack":[["a",0],["b",0],["c",1]],"heap":[["In the pool","\"chai\""],["Made with new","\"chai\""]]}
`a` and `b` hold the same address. `new` insists on a stone of its own.
@end

`==` compares **addresses**. `equals` compares **letters**. And text that comes from a user, a file or a database never comes from the pool. So:

::: mistake
`if (password == "secret")`. It may work in your small test, because both texts are in the pool, and then fail with a real user. For text, always `equals`. And if the variable could be `null`, put the known text first: `"yes".equals(answer)` can't crash.
:::

::: class
Two people have the same name and the same face: twins. `equals` looks at the face and says: the same. `==` looks at the Aadhaar number and says: two people.
:::

### Which one comes first?
```run
System.out.println("apple".compareTo("banana"));
System.out.println("mango".compareTo("mango"));
System.out.println("Zebra".compareTo("apple"));
```

Below zero: the first one comes earlier. Zero: the same. Above zero: later. But look at the last line: capital letters come *before* all small ones, so Zebra stands before apple. `compareToIgnoreCase` puts that right.

## Going through the letters
```run
String word = "education";
int vowels = 0;

for (char c : word.toCharArray()) {
    if ("aeiou".indexOf(c) >= 0) vowels++;
}
System.out.println(vowels);
```

`"aeiou".indexOf(c) >= 0` means "is c one of these?". For letters there are more helpers: `Character.isDigit(c)`, `Character.isLetter(c)`, `Character.toUpperCase(c)`.

A `char` is a number behind the scenes. So `c - 'a'` turns a into 0, b into 1 and so on, and an array can count letters:

```run
int[] count = new int[26];
for (char c : "banana".toCharArray()) count[c - 'a']++;

for (int i = 0; i < 26; i++)
    if (count[i] > 0) System.out.print((char) ('a' + i) + "=" + count[i] + " ");
```

## StringBuilder: the slate
Join ten thousand pieces with `+` in a loop, and Java carves ten thousand stones. Each one is a full copy of the last, plus a bit.

```run
StringBuilder sb = new StringBuilder();
for (int i = 1; i <= 5; i++) {
    sb.append(i).append(" ");
}
System.out.println(sb.toString().strip());

StringBuilder word = new StringBuilder("Java");
word.append("!").insert(0, "Hello ").reverse();
System.out.println(word);
```

One slate, and you go on writing on it. At the end, `toString()` makes a String of it.

@art compare
{"left":{"title":"String","sub":"A stone","points":["Never changes","Every change makes a new one","For names, answers, settings: almost everything"]},"right":{"title":"StringBuilder","sub":"A slate","points":["Changes in place","append, insert, reverse, deleteCharAt","For building text in a loop"]}}
A few pieces with + are fine. In a loop, take the slate.
@end

### And StringBuffer?
It's the older brother, with the same methods. It's safe when several threads write at the same time, and pays for that with a little speed. You'll hardly ever need it, but you'll be asked:

| | String | StringBuilder | StringBuffer |
|---|---|---|---|
| Changes? | no | yes | yes |
| Safe with many threads? | yes, it can't change | no | yes |
| Speed when building | slow | the quickest | a bit slower |
| Since | 1.0 | 5 | 1.0 |

## Long text in one piece
```run
String card = """
    Name:  Asha
    City:  Indore
    "Practice daily"
    """;
System.out.print(card);
```

Three quotes open and close a **text block**, since Java 15. New lines and quotes just stay, and the spaces at the left edge fall away.

### A "stupid" question: if a String never changes, why may I write name = "Ravi" after name = "Asha"?
You didn't change the stone. You pointed your finger at another one. The *variable* may point somewhere else. The *text* "Asha" is still the same, and if nobody points at it any more, Java clears it away one day.

## Practice
::: try Is a word the same forwards and backwards?
```run
String word = "Nitin";
String back = new StringBuilder(word).reverse().toString();
System.out.println(word.equalsIgnoreCase(back));
```
It's called a **palindrome**. In an interview they'll ask for one without `reverse`: two fingers, one at each end, as with the array.
:::
::: try Do two words have the same letters? "listen" and "silent".
```run
char[] a = "listen".toCharArray(), b = "silent".toCharArray();
Arrays.sort(a);
Arrays.sort(b);
System.out.println(Arrays.equals(a, b));
```
These are called **anagrams**. Sort both, compare once.
:::
::: try Hide a mobile number, so that only the last four digits are left: ******3210.
```run
String mobile = "9876543210";
System.out.println("*".repeat(6) + mobile.substring(6));
```
:::
::: ask How many objects does `new String("chai")` make?
Up to two: one in the pool for the text in quotes, if it wasn't there yet, and one from `new`.
:::
::: ask Why is String immutable? Give two reasons.
So that the pool can share one text safely, and so that checked things like file names or addresses can't change afterwards. It's also safe with many threads, and it can remember its hash code, which makes maps quick.
:::

::: remember
A String is a stone, so catch the new one. `equals` for text, never `==`. In a loop, build with StringBuilder.
:::

*Want to go deeper? Java Advanced has two chapters on text: Strings in Depth, and StringBuilder, Formatting and Regex.*
