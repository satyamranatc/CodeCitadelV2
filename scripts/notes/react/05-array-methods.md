# JavaScript Again: map, filter, reduce
part: Stage 1: Before React
> Working on whole lists by saying what you want, the way React shows everything.
---
## The belt in the factory
Mangoes roll in on a belt. The first station washes each one. The second throws out the bad ones. The third weighs them all and writes *one* number on a slip. Nobody runs around with a basket. Each station knows only its small task.

Up to now you've carried the basket: empty list, loop, `push`. Now you build stations.

## map: something new from each one
```run
const prices = [100, 250, 40];

const withTax = [];
for (const p of prices) withTax.push(p * 1.18);
console.log(withTax);

console.log(prices.map((p) => p * 1.18));
```

Five things in, five things out. `map` asks you only one question: "What should *one* become?" It does the rest.

This is the line that shows every list in React:

```js
{courses.map((c) => <li key={c.id}>{c.name}</li>)}
```

A list of data goes in, a list of elements comes out. Nothing more is behind it.

## filter: who may stay?
```run
const students = [
  { name: "Asha", marks: 78 },
  { name: "Kabir", marks: 35 },
  { name: "Diya", marks: 91 },
];

console.log(students.filter((s) => s.marks >= 40));
```

The function answers yes or no. Whoever gets a yes stays. The original isn't touched.

## find: just the one
```run
const students = [{ id: 1, name: "Asha" }, { id: 2, name: "Kabir" }];

console.log(students.find((s) => s.id === 2));
console.log(students.find((s) => s.id === 9));
```

`filter` always gives a list, even an empty one. `find` gives the thing itself, or `undefined`. So check afterwards.

## Built one after the other
```run
const students = [
  { name: "Asha", marks: 78 }, { name: "Kabir", marks: 35 }, { name: "Diya", marks: 91 },
];

const names = students
  .filter((s) => s.marks >= 40)
  .toSorted((a, b) => b.marks - a.marks)
  .map((s) => `${s.name} (${s.marks})`);

console.log(names);
```

Read it aloud: "The ones who passed, best first, name with marks." The code nearly *is* the sentence. That's what this style is about: you say *what*, not *how*.

## reduce: from many, one
`reduce` frightens people. So let's do it by hand. You're counting money, coin by coin, and you always remember one number:

```run
const coins = [10, 5, 20];

const total = coins.reduce((soFar, coin) => {
  console.log(`I had ${soFar}, plus ${coin}`);
  return soFar + coin;
}, 0);

console.log("Total", total);
```

`soFar` is what you've got in your head. `0` at the end is what's in your head before you begin. What you give back is what you remember for the next coin.

It doesn't have to be a number. Counting how often something comes up:

```run
const votes = ["tea", "coffee", "tea", "tea"];

const count = votes.reduce((all, v) => ({ ...all, [v]: (all[v] ?? 0) + 1 }), {});
console.log(count);
```

## forEach, some, every, includes
```run
const marks = [78, 35, 91];

console.log(marks.some((m) => m < 40));
console.log(marks.every((m) => m >= 40));
console.log(marks.includes(91));
marks.forEach((m, i) => console.log(i, m));
```

`forEach` gives nothing back. It's only for doing something. That's why you can't show a list with it in React.

| I want | I take |
|---|---|
| Something from each one | `map` |
| Only some of them | `filter` |
| Exactly one | `find` |
| One value from all | `reduce` |
| Yes or no | `some`, `every`, `includes` |

::: mistake
`list.map((x) => { <li>{x}</li> })`. Curly brackets without `return`, and the list is empty, without an error. Use round brackets, or write `return`. This one will find you. Smile at it when it comes.
:::

::: class
"Bring me every red shirt from the cupboard, folded." You don't say: "Open the door, take the first shirt, look, is it red?..." People who say what they want are understood faster. By computers as well.
:::

### A "stupid" question: is a normal loop bad now?
Not at all. If you understand the loop and not the `reduce`, write the loop. In JSX, though, you need something that gives back a value, and there `map` is the natural way.

## Check yourself
::: ask What does filter give when nothing fits? And find?
`filter` an empty list, `find` gives `undefined`.
:::
::: ask Why can't you show a list with forEach in React?
It gives back nothing. `map` gives a new list, and that's what React shows.
:::
::: ask What's the 0 at the end of reduce?
The starting value, so what's remembered before the first item.
:::
::: ask Interview: how do you get the total of a basket with price and quantity?
`items.reduce((sum, i) => sum + i.price * i.qty, 0)`.
:::
::: try A list of ten expenses with category and amount. Give: all above ₹500, the total, and the total per category.
Three belts. Write the sentence first, then the code.
:::

::: remember
Say what, not how. `map` for each, `filter` for some, `find` for one, `reduce` for all in one.
:::
