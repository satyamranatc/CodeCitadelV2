# JavaScript Again: Values and Decisions
part: Stage 1: Before React
> Variables, types, conditions and loops, just as much as you'll need in React.
---
## The student who began at the top
A student came to me: "Sir, React is too difficult. I've been stuck for three weeks." We looked at it together. He wasn't stuck on React. He was stuck on `=>`, on `...`, on `map`. React was only the place where it showed.

It's like learning to drive in heavy traffic without knowing where the brake is. The traffic isn't the problem. So first we go to an empty field. Eight short chapters of JavaScript, and only the parts that you'll meet in React every single day. Jaldi mat karo.

If a page here is easy for you, good. Do the questions at the end, and go on.

## Boxes with names
```run
const name = "Asha";
let days = 3;

days = days + 1;
console.log(name, "has practised for", days, "days");
```

`const` is a box that you close after filling. `let` is one that stays open. In React you'll write `const` nearly always. That sounds strange, "but the values change!". Wait for chapter 18, it's one of the most beautiful ideas in it.

```run fails
const name = "Asha";
name = "Kabir";
```

You'll still see `var` in old code. It ignores the walls of blocks. Leave it there.

## What's in the box?
```run
console.log(typeof "tea", typeof 12, typeof true, typeof undefined);
console.log(typeof null, typeof [1, 2], typeof { a: 1 });
```

`null` says "object". That's a mistake from 1995 that nobody may repair any more, because half of the web would break. `undefined` means: nobody has put anything in. `null` means: somebody has put "nothing" in, on purpose.

## Equal, and really equal
```run
console.log(5 == "5", 5 === "5");
console.log(0 == "", 0 === "");
```

Two equals signs first make things the same type and then compare. That's like a guard who lets you in because your brother has a pass. Always take three.

## Deciding
```run
const marks = 72;

if (marks >= 75) {
  console.log("Distinction");
} else if (marks >= 40) {
  console.log("Passed");
} else {
  console.log("Once more");
}

const word = marks >= 40 ? "Passed" : "Once more";
console.log(word);
```

The last form, with `?` and `:`, is called **ternary**. Read it as a question: "Marks at least 40? Then this, otherwise that." In React it becomes your best friend, because it *gives back a value*. An `if` doesn't, it only does something.

## True, and nearly true
JavaScript can treat *every* value as yes or no. These are "no":

```run
for (const v of [false, 0, "", null, undefined, NaN]) {
  console.log(String(v).padEnd(10), v ? "yes" : "no");
}
console.log("Empty list:", [] ? "yes" : "no");
```

All the rest is "yes", even an empty list. Remember that `0` is a "no". In chapter 15 it will write a zero onto your page, and you'll know why.

## Two shortcuts with a brain
```run
const user = null;
const isAdmin = true;

console.log(isAdmin && "Show the button");
console.log(user || "Guest");
console.log(0 || 10, 0 ?? 10);
```

- `a && b`: if a is a "yes", give me b.
- `a || b`: if a is a "no", take b instead.
- `a ?? b`: take b only if a is *missing*, so `null` or `undefined`. The zero counts as a real answer.

Somebody owes you ₹0. That's an answer, not a missing one. So `??`.

## Again and again
```run
const teas = ["Masala", "Ginger", "Plain"];

for (const tea of teas) {
  console.log(tea);
}
```

`for...of` is enough for you. In React you'll hardly write loops at all, because there's something more elegant. Chapter 5.

::: class
A carpenter who fetches his hammer from the shop every time will never build a cupboard. The small things have to lie in your hand, so that your head is free for the big ones.
:::

::: mistake
Learning React and JavaScript at the same time, and never knowing which of the two is just annoying you. When something puzzles you, ask first: "Is this React, or is it JavaScript?" In nine out of ten cases it's JavaScript.
:::

### A "stupid" question: how good must my JavaScript be?
Good enough for these eight chapters. You don't need prototypes, not `call` and `apply`, and no regular expressions. You need functions, objects, lists and waiting.

## Check yourself
::: ask When do you take ??, and when ||?
`??` replaces only `null` and `undefined`. `||` also replaces 0, empty text and false. For numbers, nearly always `??`.
:::
::: ask What does 0 && "Hello" give?
0. The left side is a "no", so it's given back itself.
:::
::: ask What's the difference between an if and a ternary?
A ternary is a value that you can put anywhere. An `if` is a command.
:::
::: ask Interview: == or ===?
`===` compares type and value. `==` converts first, and has rules that nobody can remember. I use `===`.
:::
::: try Write a line that gives "Good morning" before 12, "Good afternoon" before 17, and otherwise "Good evening".
Once with `if`, once with two ternaries. Which one would you like to find in someone else's code?
:::

::: remember
`const` nearly always, three equals signs, `??` for missing things. And always ask: is this React, or JavaScript?
:::
