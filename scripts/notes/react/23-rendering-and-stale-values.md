# Why Does It Draw Again?
part: Stage 3: State and hooks
> What makes a component render, old photos in new functions, and honest dependency lists.
---
## The old photo in the wallet
An uncle always shows the same photo of his daughter: five years old, with a gap in her teeth. "She starts school soon." She's a doctor now. The photo isn't *wrong*. It was right when it was taken. He just never got a new one.

In React, functions sometimes show such old photos. If you've understood this chapter, you'll solve in five minutes what others search for all day.

## When does React draw?
There are only three reasons:

1. Its **state** changed.
2. Its **parent** was drawn again.
3. A **context** it uses has changed (chapter 28).

"Because the props changed" isn't on the list! That surprises many people. If the parent draws, the children draw too, whether their props are new or not:

```app
import { useRef, useState } from "react";

function Times() {
  const n = useRef(0);
  n.current++;
  return <small>drawn {n.current} times</small>;
}
function Child() {
  return <p>I get no props at all: <Times /></p>;
}

export default function App() {
  const [text, setText] = useState("");
  return (
    <>
      <input aria-label="Type something" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type something" />
      <Child />
    </>
  );
}
%%
%%
type Type something=a
type Type something=ab
see drawn 3 times
```

(Counting while drawing isn't clean, here it only serves as a measuring device.)

**Is that bad?** Usually not. Drawing here means "run the function and compare". The real page is only touched where something is different. Don't be afraid of re-rendering. Be afraid of *slow* rendering, and measure that first.

## Every photo has its own functions
```app
import { useState } from "react";

export default function App() {
  const [n, setN] = useState(0);
  const [said, setSaid] = useState("");

  function later() {
    setTimeout(() => setSaid(`I saw ${n}`), 1500);
  }

  return (
    <>
      <p>Now: {n}. {said}</p>
      <button onClick={() => setN(n + 1)}>One more</button>
      <button onClick={later}>Tell me in a moment</button>
    </>
  );
}
%%
%%
click Tell me in a moment
click One more
click One more
wait 1700
see Now: 2. I saw 0
```

First press "Tell me", and then quickly "One more" a few times. It says the *old* number. The function was born in the photo with n = 0. In its rucksack there's a 0, for ever. That's the **closure** from chapter 2.

And here that's even right! If you send a message to Asha and then switch to Kabir, it should still go to *Asha*.

## When the old photo becomes a mistake
```app bad
import { useEffect, useState } from "react";

function Wrong() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN(n + 1), 500);
    return () => clearInterval(id);
  }, []);
  return <p>Wrong: {n}</p>;
}
function Right() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN((old) => old + 1), 500);
    return () => clearInterval(id);
  }, []);
  return <p>Right: {n}</p>;
}
export default function App() {
  return <><Wrong /><Right /></>;
}
%%
%%
wait 1700
see Wrong: 1
see Right: 3
```

The first one stops at 1. The effect ran once, with the photo in which n is 0. So it says "0 + 1" every half second. It's called a **stale closure**.

`[]` was a *lie*: "I use nothing." But you do use `n`. Whoever lies to the list gets old photos.

## Four honest ways
| Situation | Way out |
|---|---|
| New value from the old one | A recipe: `setN((old) => old + 1)`. Then you no longer need `n` |
| The effect should follow the value | Put it in the list |
| A function or an object is in the list and is new each time | Move it into the effect, or out of the component |
| You want to *read* the newest value without starting again | A ref (next chapter), or `useEffectEvent` in newer versions |

About the third one:

```jsx
function Chat({ room }) {
  const options = { room, server: "x" };      // a new box with every drawing
  useEffect(() => connect(options), [options]); // so it connects anew every time

  useEffect(() => connect({ room, server: "x" }), [room]); // better: build it inside
}
```

`{} === {}` is false. Chapter 3 comes back again and again.

::: class
A letter isn't a phone call. In it stands what was true when it was written. If you need to know what's true *now*, you have to ask again.
:::

::: mistake
`// eslint-disable-next-line react-hooks/exhaustive-deps`. That's unscrewing the smoke alarm because it beeps. When the linter complains, it's nearly always the effect that's built wrongly, not the rule.
:::

### A "stupid" question: why doesn't React just always give me the newest value?
Then values could change in the middle of your function, between two lines. Above it says 3 books, below the price for 4. Photos are calm. You can rely on everything in one photo belonging together.

## Check yourself
::: ask Name the reasons why a component is drawn again.
Its own state, its parent was drawn, or a context it uses changed.
:::
::: ask What is a stale closure?
A function that holds values from an older drawing, for example in a timer that was only set up once.
:::
::: ask An object in the dependency list makes the effect run every time. Why?
With each drawing it's a new object, and `===` says different. Build it inside the effect, and put the simple values in the list.
:::
::: ask Interview: does a child re-render if its props haven't changed?
Yes, if the parent renders, unless it's wrapped in `memo` or the React Compiler does it. Usually that's harmless, because the DOM is only changed where there's a difference.
:::
::: try Change the timer from "Wrong" so that the step can be chosen: 1, 5 or 10. What belongs in the list now?
And what happens to the clock when you switch the step? If it stumbles, think about why.
:::

::: remember
Every drawing is a photo with its own functions. Don't lie to the list. And don't fear drawing, only slow drawing.
:::
