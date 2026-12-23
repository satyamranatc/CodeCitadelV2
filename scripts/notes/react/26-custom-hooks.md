# Your Own Hooks
part: Stage 3: State and hooks
> Taking logic out of a component and giving it a name, and the two rules all hooks have.
---
## "Make tea"
As a child somebody told you: "Put on water. When it boils, leaves in. Then milk. Then sugar. Wait. Strain." Today someone says "Make tea", and you know all of it. Six steps have got *one name*.

An own hook is that. Not a new trick of React. Just several lines that belong together, in a function that has a name.

## From two components, one habit
```app
import { useState } from "react";

function useToggle(start = false) {
  const [on, setOn] = useState(start);
  const toggle = () => setOn((old) => !old);
  return [on, toggle];
}

function Heart() {
  const [liked, toggle] = useToggle();
  return <button onClick={toggle}>{liked ? "Liked" : "Like"}</button>;
}
function Answer() {
  const [open, toggle] = useToggle();
  return <p><button onClick={toggle}>{open ? "Hide" : "Show the answer"}</button>{open && "42"}</p>;
}

export default function App() {
  return <><Heart /><Answer /></>;
}
%%
%%
click Like
see Liked
not 42
click Show the answer
see 42
```

Do Heart and Answer now share a state? **No!** They share the *recipe*, not the tea. Everybody who calls `useToggle` gets their own cup. That's the most common misunderstanding about hooks.

## One that's really useful
Something that survives a reload:

```jsx
function useStored(key, start) {
  const [value, setValue] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? start; } catch { return start; }
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
}

const [theme, setTheme] = useStored("theme", "light");
```

From outside it looks like `useState`. The rest is hidden. Look at the first line: `useState(() => …)` with a function. Then it only reads the storage *once*, and not at every drawing.

## Waiting until somebody stops typing
```app
import { useEffect, useState } from "react";

function useDebounced(value, ms) {
  const [late, setLate] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setLate(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return late;
}

export default function App() {
  const [text, setText] = useState("");
  const search = useDebounced(text, 600);
  return (
    <>
      <input aria-label="Search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search" />
      <p>Would ask the server for: <b>{search || "nothing"}</b></p>
    </>
  );
}
%%
%%
type Search=pyt
type Search=python
see for: nothing
see for: python
```

Read `App` once more. It tells the story: there's text, and a late version of it. *How* the lateness works doesn't concern it. That's what it's about: the component says **what**, the hook knows **how**.

## The two rules
React recognises your hooks by one thing only: the *order* in which they're called. First page of the notebook, second page, third. So:

1. **Only at the very top.** Not in an `if`, not in a loop, not after an early `return`.
2. **Only in components and in other hooks.** Not in a normal function, not in an event.

```jsx
if (user) {
  const [n, setN] = useState(0);   // Don't: sometimes page 1, sometimes not
}
```

If somebody rips out a page, all the later ones move along, and Asha's name is on the page for the price. The name must begin with `use`, so that the linter can watch over it.

## When is it worth it?
- The same logic in two places.
- One place, but a component in which you no longer see the page for all the effects.

And when not? If it can be a normal function without any hook in it, let it be one: `formatPrice`, not `useFormatPrice`.

::: class
You can recognise a good tool by its handle. Nobody has to know how a mixer works inside. One switch, and you know what comes out.
:::

::: mistake
A hook `useEverything()` that gives back 14 things. That isn't a tool, it's the drawer from chapter 7. One hook, one task, and a name that says it.
:::

### A "stupid" question: is a hook a component without a picture?
You could say so. A component gives back something to look at, a hook gives back values and functions. Both may use other hooks. That's all.

## Check yourself
::: ask Two components use useToggle. Do they share the state?
No. Each call has its own. Only the logic is shared.
:::
::: ask Why mustn't hooks stand in an if?
React recognises them by their order. If one is sometimes missing, the others get the wrong values.
:::
::: ask What must the name of a hook begin with?
With `use`.
:::
::: ask Interview: why custom hooks?
To take logic with state or effects out of components, to reuse and test it, and to give it a name. The component then reads like a description.
:::
::: try Write `useOnline()`, which says whether the device has internet.
`navigator.onLine`, and the events `online` and `offline` on `window`. Think of the cleanup. Test it with F12, *Network*, "Offline".
:::

::: remember
Share the recipe, not the tea. Always at the top, always in the same order. The component says what, the hook knows how.
:::
