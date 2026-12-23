# Performance and React DevTools
part: Stage 5: Modern React
> Measure, find, fix: the Profiler, the usual suspects, and long lists.
---
## The doctor who prescribed before examining
"Doctor, I'm..." - "Here, take these tablets." - "But I haven't said yet..." - "Three times a day."

You'd never go there again. But when an app feels slow, that's exactly what most people do: `useMemo` here, `memo` there, sprinkled like salt. Then it's just as slow, only harder to read.

## First: slow *when*?
| It's slow when… | Then the cause is probably… | Chapter |
|---|---|---|
| The page is first opened | Too much code, pictures too large | 35 |
| Waiting for data | Questions one after the other, a slow server | 22, 6 |
| Typing or pressing | Too much is drawn | This one |
| Scrolling | Too many elements, heavy CSS | This one, CSS notes |

Four different illnesses. `useMemo` helps with *one* of them, sometimes.

## React DevTools
An extension for Chrome, Firefox and Edge. After installing there are two new tabs in F12:

- **Components:** the tree with your names. Click on one, and see its props, state and hooks. You can even change them.
- **Profiler:** press record, do what's slow, stop. Then you see for each picture *who* was drawn, *how long* it took, and *why*. Turn on in the settings: "Record why each component rendered while profiling".

Even simpler: "Highlight updates when components render". Every component that's drawn flashes. Type a letter in the search field. Does the *footer* flash? There you have it.

Measure in the finished build (`npm run build`, `npm run preview`). In development, React is several times slower, because it's checking everything.

## The usual suspects
**1. The state lives too high up.** By far the most common one:

```app
import { useRef, useState } from "react";

function Expensive() {
  const n = useRef(0);
  n.current++;
  return <p>Large table, drawn {n.current} times</p>;
}
function Search() {
  const [text, setText] = useState("");
  return <input aria-label="Low" value={text} onChange={(e) => setText(e.target.value)} placeholder="State lives down here" />;
}
function High() {
  const [text, setText] = useState("");
  return <div><input aria-label="High" value={text} onChange={(e) => setText(e.target.value)} placeholder="State lives up here" /><Expensive /></div>;
}
function Low() {
  return <div><Search /><Expensive /></div>;
}

export default function App() {
  return <><High /><Low /></>;
}
%%
input { width: 240px; max-width: 100%; } div { margin-bottom: 14px; }
%%
type High=a
type High=ab
type Low=a
type Low=ab
see drawn 3 times
see drawn 1 times
```

Type in both. On top the table is drawn with every letter, below never. No `memo`, no `useMemo`. Only *moved*.

**2. It can't be moved down? Pass it through.** What comes in as `children` was built by somebody else, and isn't drawn again:

```jsx
function ScrollBox({ children }) {
  const [y, setY] = useState(0);              // changes all the time
  return <div onScroll={(e) => setY(e.currentTarget.scrollTop)}>{children}</div>;  // children stay as they are
}
```

**3. Ten thousand rows.** Nobody sees 10,000 rows. The screen shows 20. **Virtualisation** draws only those that can be seen, and swaps them while scrolling. Libraries: `@tanstack/react-virtual`, `react-window`. Or, more simply: pages, or `content-visibility: auto`.

**4. Work in the picture.** Sorting 5,000 things with every letter. *Now* `useMemo` is right.

**5. Questions like beads on a string.** Component A loads, then draws B, which loads, then C. It's called a **waterfall**. Ask at the top, for everything at once.

## Then once more
Measure, *one* change, measure. If the number hasn't moved, throw the change out. Really. Optimisation that brings nothing isn't neutral, someone has to read it.

::: class
Before he does anything, a good mechanic asks: "*When* does it make the noise? When braking or in the curve?" The question is half of the repair.
:::

::: mistake
Being afraid of every re-render. A re-render that takes 0.2 milliseconds is no problem, not even if it happens a hundred times. Look for the *one* that takes 80.
:::

### A "stupid" question: how fast is fast enough?
An answer within 100 milliseconds feels immediate. Smooth movement needs 16 per picture. Up to one second people keep their train of thought. After ten they've gone to make tea, and perhaps they don't come back.

## Check yourself
::: ask What's the first step when an app feels slow?
Ask when exactly, and measure. Loading, waiting for data, and drawing are different problems.
:::
::: ask Why do you measure in the production build?
In development React checks a lot in addition and is much slower. The numbers would mislead.
:::
::: ask Why aren't children drawn again when their frame changes its state?
They were made by the component outside. It wasn't drawn, so they're the same objects.
:::
::: ask Interview: how do you optimise a slow React app?
Find out with the Profiler what's slow. Then in this order: put state lower down, pass content as children, load less code, draw fewer rows, and only then remember things with memo and useMemo. After each step, measure.
:::
::: try Turn on "Highlight updates" on your largest project, and simply use it for two minutes.
Write down three things that flash although they have nothing to do with it. Repair one of them, only by moving.
:::

::: remember
First ask *when*, then measure, then move. Remembering comes last. And fear no re-render that nobody can feel.
:::
