# useMemo, useCallback, memo
part: Stage 3: State and hooks
> Remembering results, when it helps, when it only gets in the way, and what the React Compiler changes.
---
## Asking the same thing again
"What's 17 times 23?" You work it out: 391. A minute later: "What's 17 times 23?" You don't work it out again, you still know it. But: "How much is 2 plus 2?" Nobody writes *that* down. Writing it down would take longer than working it out.

This chapter is about exactly that difference. And most of the code in the world gets it wrong, by writing down everything.

## useMemo: remember a result
```app
import { useMemo, useState } from "react";

function slowPrimes(max) {
  const found = [];
  for (let n = 2; n <= max; n++) {
    let prime = true;
    for (let d = 2; d < n; d++) if (n % d === 0) prime = false;
    if (prime) found.push(n);
  }
  return found;
}

export default function App() {
  const [max, setMax] = useState(3000);
  const [name, setName] = useState("");

  const primes = useMemo(() => slowPrimes(max), [max]);

  return (
    <>
      <p>{primes.length} primes up to {max}</p>
      <button onClick={() => setMax(max + 1000)}>1,000 more</button>
      <input aria-label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Type here" />
    </>
  );
}
%%
%%
see 430 primes up to 3000
click 1,000 more
see 550 primes up to 4000
```

"Work it out, and only do it again when `max` changes." Typing in the field stays quick, because then nothing is calculated.

## memo: don't draw the child again
You know it: if the parent draws, so do the children. With `memo` you say: "Only if its props are different."

```app
import { memo, useCallback, useRef, useState } from "react";

const Row = memo(function Row({ name, onPick }) {
  const n = useRef(0);
  n.current++;
  return <p><button onClick={() => onPick(name)}>{name}</button> drawn {n.current} times</p>;
});

export default function App() {
  const [text, setText] = useState("");
  const [picked, setPicked] = useState("nobody");

  const fresh = (name) => setPicked(name);
  const kept = useCallback((name) => setPicked(name), []);

  return (
    <>
      <input aria-label="Type" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type here" />
      <Row name="Asha" onPick={fresh} />
      <Row name="Kabir" onPick={kept} />
      <p>Picked: {picked}</p>
    </>
  );
}
%%
%%
type Type=a
type Type=ab
see Asha drawn 3 times
see Kabir drawn 1 times
click Kabir
see Picked: Kabir
```

Both have `memo`. Asha is drawn every time all the same! Because `fresh` is a *new function* in every photo, and new is different. `useCallback` keeps the same one.

| Tool | Remembers |
|---|---|
| `useMemo(() => work(x), [x])` | A result |
| `useCallback(fn, [x])` | The function itself. The same as `useMemo(() => fn, [x])` |
| `memo(Component)` | The last picture, as long as the props are the same |

They only work as a *team*. `useCallback` without a `memo` on the other side does nothing at all, except make your code harder to read.

## When?
1. **Measure first.** The Profiler (chapter 39) shows whether something is slow.
2. **Then see whether you can build it better.** Often the state is only sitting too high up. Move it down, into its own small component, and the problem is gone without any remembering.
3. **Only then** remember something.

It's worth it for: calculations over thousands of things, long lists, charts, values that are in the list of an effect.

## The React Compiler
Since late 2025 there's a tool that does this work for you: the **React Compiler**. While building, it looks at your components and remembers exactly what's worth it. In a project that uses it, you write hardly any `useMemo` and `useCallback` by hand.

It has one condition: your components must be *pure*. No writing on the wall, no counting outside. Whoever learnt chapter 12 properly now gets speed as a present.

You still have to know these three hooks: for older projects, for interviews, and so that you understand what it's doing.

::: class
A student writes *every* sentence of the lecture down. In the end she has 40 pages and heard nothing. Her neighbour wrote down three formulas. Remembering costs something too.
:::

::: mistake
`useMemo(() => a + b, [a, b])`. Comparing the list takes longer than the sum. That's not optimisation, it's decoration.
:::

### A "stupid" question: may I rely on useMemo never calculating again?
No. React may forget it. It's a tool for speed, not for truth. Your app must also be right without it, only slower.

## Check yourself
::: ask What's the difference between useMemo and useCallback?
`useMemo` keeps the result of a function, `useCallback` keeps the function itself.
:::
::: ask A child with memo is still drawn every time. Why?
One prop is new each time: an object, a list or a function that's made in the parent while drawing.
:::
::: ask What do you do before you write useMemo?
Measure, and check whether the state can live further down.
:::
::: ask Interview: when would you use useMemo?
For calculations that are measurably expensive, and for values that need a stable identity, for `memo` children or effects. With the React Compiler I leave it to the compiler.
:::
::: try A list of 5,000 names with a search field, and beside it a dark-mode switch. Switch it. Does it stick?
First solve it without `useMemo`, only by moving the state. Then with it. Which one do you like better?
:::

::: remember
Don't write down 2 plus 2. Measure, move, remember, in this order. And the three only work as a team.
:::
