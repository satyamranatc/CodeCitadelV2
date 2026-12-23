# JavaScript Again: Waiting
part: Stage 1: Before React
> Callbacks, promises, async and await, explained with a token at a food counter.
---
## The token at the counter
You order a dosa at a busy place. The man doesn't stand there with you for ten minutes, blocking everybody behind you. He gives you a *token*: number 47. You sit down, talk to your friend. When 47 is called, you get up.

JavaScript has only *one* man at the counter. If he waited for every dosa, the whole page would stand still. So he gives out tokens. Such a token is called a **promise**.

## What happens first?
Guess before you look:

```run
console.log("1. Order");
setTimeout(() => console.log("3. Dosa is ready"), 0);
console.log("2. Sit down");
```

Zero milliseconds, and still last! The man first finishes *everything* that's in his hand. Only then does he look who's waiting. If you understand this, asynchronous code isn't a mystery any more.

## The token
```run
const dosa = new Promise((ready, sorry) => {
  setTimeout(() => ready("Masala dosa"), 50);
});

console.log(dosa);
dosa.then((d) => console.log("Eating:", d));
```

A promise has three moments: *pending* (you wait), *fulfilled* (it's there), *rejected* (there's no batter left). With `.then` you say what should happen when your number is called.

You'll rarely write `new Promise` yourself. You'll *get* them, from `fetch` for example.

## async and await: like normal reading
```run
const wait = (ms) => new Promise((ready) => setTimeout(ready, ms));

async function lunch() {
  console.log("Ordered");
  await wait(50);
  console.log("Eaten");
  return "Full";
}

const result = lunch();
console.log("Meanwhile I'm reading the newspaper");
console.log(await result);
```

`await` means "wait *here*, in this function". The others go on. That's why "Meanwhile" comes before "Eaten".

Two rules:

1. `await` only works in a function with `async` in front, or at the very outside of a module.
2. An `async` function **always** gives back a promise. Even if it says `return "Full"`.

## When there's no batter left
```run
const cook = async (dish) => {
  if (dish === "sushi") throw new Error("We don't have that");
  return dish;
};

try {
  console.log(await cook("dosa"));
  console.log(await cook("sushi"));
} catch (error) {
  console.log("Sorry:", error.message);
} finally {
  console.log("The table is free again");
}
```

`finally` happens in both cases. In React, that's where you'll turn off the "Loading…".

## One after another, or all together?
```run
const wait = (ms, x) => new Promise((r) => setTimeout(() => r(x), ms));
const time = async (job) => { const t = Date.now(); await job(); return Math.round((Date.now() - t) / 100) * 100; };

console.log(await time(async () => { await wait(100); await wait(100); await wait(100); }), "ms one after another");
console.log(await time(() => Promise.all([wait(100), wait(100), wait(100)])), "ms together");
```

Three friends order. If each one waits until the one before has eaten, it takes three times as long. `Promise.all` orders for everybody at once and waits until the last one has got theirs. If one fails, the whole thing fails. With `Promise.allSettled` you hear from each one separately.

::: class
A mother puts rice on the stove, and *while* it cooks she cuts vegetables, and answers the phone. She has only two hands. She isn't doing three things at once. She's only never waiting beside the pot.
:::

::: mistake
Forgetting `await`. `const user = getUser()` gives you the token and not the dosa. In React you then see `[object Promise]`, or nothing at all. If something is `undefined` although it's clearly there on the server: count your `await`s.
:::

### A "stupid" question: why doesn't JavaScript simply wait?
Because the same man also reacts to clicks and draws the page. If he stands still, everything is frozen: no scrolling, no button, nothing. You've seen pages like that.

## Check yourself
::: ask In which order: log A, setTimeout 0 with log B, log C?
A, C, B. What's waiting has its turn only when the running code is finished.
:::
::: ask What does an async function give back?
Always a promise.
:::
::: ask When Promise.all?
When several things don't depend on each other. Then it takes only as long as the slowest one.
:::
::: ask Interview: what's the difference between then and await?
Both wait for a promise. `await` reads like normal code, and errors go through `try`/`catch`. `then` is handy for short chains, and in places where `await` isn't allowed.
:::
::: try Write a function `retry(job, 3)` that tries again up to three times when something goes wrong.
A loop, a `try`, an `await`. You'll really need this one day.
:::

::: remember
One man at the counter, many tokens. `await` waits here, not everywhere. And count your `await`s.
:::
