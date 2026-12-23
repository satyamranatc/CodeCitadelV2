# JavaScript Again: Functions
part: Stage 1: Before React
> Arrow functions, giving a function to somebody else, and functions that remember.
---
## The recipe and the dish
Somebody gives you a recipe for poha. Do you have breakfast now? No. You've got a piece of paper. Only when you *do* it do you get something to eat.

A function is the paper. The brackets `()` are the cooking. If you keep these two apart, half of all React mistakes will never happen to you.

```run
function poha() {
  return "A plate of poha";
}

console.log(poha);
console.log(poha());
```

The first line shows the paper. The second one shows breakfast.

## The same thing, shorter
```run
function add(a, b) {
  return a + b;
}
const add2 = (a, b) => {
  return a + b;
};
const add3 = (a, b) => a + b;

console.log(add(2, 3), add2(2, 3), add3(2, 3));
```

The third is an **arrow function** without curly brackets. Then the result is given back by itself. With curly brackets you have to write `return`.

```run
const wrong = (n) => { n * 2 };
const right = (n) => n * 2;
const object = (n) => ({ double: n * 2 });

console.log(wrong(4), right(4), object(4));
```

`undefined` in the first one: curly brackets, but no `return`. In React the component then shows *nothing at all*, without an error. If you want to give back an object, put round brackets around it, otherwise JavaScript thinks the curly ones are the body.

## Values if nobody says anything
```run
const greet = (name = "friend") => `Hello, ${name}`;
console.log(greet("Diya"), "/", greet());
```

## Giving away the recipe
Now it becomes important. You can hand a function to somebody like a number:

```run
function twice(job) {
  job();
  job();
}

twice(() => console.log("Knock"));
```

`twice` doesn't know what it's doing. It only knows *when*. Such a function that you give away is called a **callback**: "Call me when it's time."

In React you'll do that all day: "Dear button, here's a function. Call it when somebody presses." Look at the difference:

```js
onClick={save}          // here's the recipe, cook it later
onClick={save()}        // cook NOW, and hang the finished dish on the button
onClick={() => save(7)} // a new recipe: "then call save with 7"
```

## Functions that remember
```run
function makeCounter() {
  let count = 0;
  return () => {
    count = count + 1;
    return count;
  };
}

const asha = makeCounter();
const kabir = makeCounter();
console.log(asha(), asha(), asha());
console.log(kabir());
```

`makeCounter` was over long ago. But the small function has packed a rucksack with everything it could see when it was born. In it lies `count`. Everybody has their own rucksack.

This is called a **closure**. It sounds like an exam question, but it's simply this: *a function never forgets where it was born.* Everything in React stands on that. And one famous mistake too:

```run
let price = 10;
const today = price;
const tellToday = () => `It costs ₹${today}`;

price = 12;
console.log(tellToday());
```

The function remembers the *picture* it was born with. In React that's called a *stale closure*, and you'll meet it in chapter 23.

::: class
You ask your friend: "Call me when the train is there." You don't stand beside the phone until then. You've handed over something: the task, and your number. That's a callback.
:::

::: mistake
Writing `onClick={save()}` and wondering why everything is saved when the page opens, but not when you press. You've served the dish instead of handing over the recipe.
:::

### A "stupid" question: which way of writing should I take?
For components, many take `function App()`, because the name is easy to see. For small things you hand over, take arrows. Both are right. Just don't mix them without a reason.

## Check yourself
::: ask What's the difference between save and save()?
`save` is the function itself. `save()` runs it, and what's left is its result.
:::
::: ask Why does (n) => { n * 2 } give nothing back?
With curly brackets you need `return`.
:::
::: ask What is a closure, in your own words?
A function that still knows the variables from the place where it was made, even when that place is long over.
:::
::: ask Interview: what is a callback?
A function that's given to another one so that it will be called later, for example when somebody presses or when data has arrived.
:::
::: try Write a function `delay(job)` that runs a job only at the third call.
You'll need a rucksack with a number in it.
:::

::: remember
The paper isn't the meal. Without brackets you hand it over, with brackets you cook. And functions remember their birthplace.
:::
