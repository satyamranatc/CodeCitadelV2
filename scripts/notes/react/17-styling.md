# Styling in React
part: Stage 2: First steps in React
> Normal CSS, CSS Modules and Tailwind in components, and class names that depend on something.
---
## The same shirt, five ways to iron it
There's no "React CSS". It's the CSS you know. The only question is: *where do I put it*, and how does it reach my component? For that there are several ways, and people argue about them as they do about cricket. In the end the shirt is smooth.

## 1. A normal file
```jsx
import "./Card.css";

export function Card({ children }) {
  return <article className="card">{children}</article>;
}
```

Simple, and good for small projects. But watch out: importing it *in* a component doesn't mean it belongs *only* to that component. The CSS applies to the whole page. Two files with `.title`, and they fight. You know this from CSS Architecture.

## 2. CSS Modules
```css
/* Card.module.css */
.card { padding: 20px; border-radius: 14px; }
.isNew { border-color: teal; }
```

```jsx
import styles from "./Card.module.css";

export function Card({ isNew, children }) {
  return <article className={`${styles.card} ${isNew ? styles.isNew : ""}`}>{children}</article>;
}
```

The name ends in `.module.css`, and Vite gives every class a unique name. Normal CSS, no fights. Nothing to install.

## 3. Tailwind
```jsx
export function Card({ children }) {
  return <article className="rounded-2xl border border-gray-200 p-5">{children}</article>;
}
```

It suits components especially well: the long line stands in one place, and everywhere else you read `<Card>`.

## Classes that depend on something
Here's the real everyday question:

```app
import { useState } from "react";

const cx = (...names) => names.filter(Boolean).join(" ");

function Tab({ active, children, ...rest }) {
  return (
    <button className={cx("tab", active && "is-active")} aria-pressed={active} {...rest}>
      {children}
    </button>
  );
}

export default function App() {
  const [day, setDay] = useState("Today");
  return (
    <>
      {["Today", "Tomorrow", "Week"].map((d) => (
        <Tab key={d} active={d === day} onClick={() => setDay(d)}>{d}</Tab>
      ))}
      <p>You're looking at: {day}</p>
    </>
  );
}
%%
.tab { border-radius: 99px; border-color: transparent; background: #eef4f4; }
.is-active { background: #006d6d; color: white; }
%%
click Week
see looking at: Week
```

`cx` is one line and does what the package `clsx` does: throw out everything that's empty, and join the rest. `active && "is-active"` gives either the name or `false`. You already know both parts!

## A button with variants
```app
const KINDS = { solid: "solid", quiet: "quiet", danger: "danger" };

function Button({ kind = "solid", children, ...rest }) {
  return <button className={`btn ${KINDS[kind]}`} {...rest}>{children}</button>;
}

export default function App() {
  return (
    <>
      <Button>Save</Button>
      <Button kind="quiet">Cancel</Button>
      <Button kind="danger" disabled>Delete</Button>
    </>
  );
}
%%
.btn { border: 0; }
.solid { background: #006d6d; color: white; }
.quiet { background: transparent; color: #006d6d; }
.danger { background: #b3261e; color: white; }
%%
see Save
```

Not `red={true} big={true}`, but *one* prop with named kinds. Then nobody can order something that's solid and quiet at the same time.

## Values that are calculated
A progress bar has 101 possible widths. You don't write 101 classes. Hand over a variable, and leave the rest to CSS:

```app
import { useState } from "react";

export default function App() {
  const [done, setDone] = useState(30);
  return (
    <>
      <div className="track" style={{ "--done": `${done}%` }}><i /></div>
      <button onClick={() => setDone(Math.min(100, done + 10))}>Next chapter</button> {done}%
    </>
  );
}
%%
.track { background: #dcebeb; border-radius: 99px; height: 12px; margin-bottom: 14px; }
.track i { display: block; height: 100%; width: var(--done); background: #006d6d; border-radius: 99px; transition: width 0.3s; }
%%
click Next chapter
see 40%
```

## Which one now?
| Situation | Take |
|---|---|
| Learning, small page | A normal file |
| You like writing CSS, a team | CSS Modules |
| Many screens, fast | Tailwind |
| A value that's calculated | `style`, or a CSS variable |

::: mistake
All four at once in one project. Then you always have to look in four places. One main way, and `style` for calculated things.
:::

::: class
Ask three grandmothers about the right way to make rotis, and you get four answers. But look at their hands: they all knead the dough long enough. That's the CSS from the last course. The rest is habit.
:::

### A "stupid" question: is style={{}} forbidden?
No. But it can't do `:hover`, no media queries, and it beats everything else. So it's fine for one number. For the look of a whole card it's the wrong tool.

## Check yourself
::: ask Why does CSS from Card.css also apply elsewhere?
An import in a component doesn't fence it in. It's normal CSS for the whole page. CSS Modules do fence it in.
:::
::: ask What does cx("a", false, "b") give?
"a b". Empty things are thrown out.
:::
::: ask How do you give a component variants?
One prop such as `kind`, and an object that knows the classes for each.
:::
::: ask Interview: which way of styling would you choose for a React project?
For a team with many screens Tailwind with its own theme, or CSS Modules if they'd rather write CSS. More important than the choice is having one, plus tokens and shared components.
:::
::: try Take the Button from above and add `size` and a "busy" state with a spinner.
Which of them is a variant, and which is a state? If it changes while you're looking, it's a state.
:::

::: remember
The CSS is the old one. One main way for each project. Variants as one prop, calculated values as a variable.
:::
