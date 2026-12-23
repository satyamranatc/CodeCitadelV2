# Props
part: Stage 2: First steps in React
> How a parent tells a component what to show, and why the child may only read it.
---
## The stamp with blank lines
A stamp that always says "Python" isn't much use. A clever one has empty lines: name ______, price ______. Same shape, different words.

These lines are called **props**, short for *properties*. They look like attributes:

```app
function Course({ name, weeks, price }) {
  return (
    <article className="card">
      <h3>{name}</h3>
      <p>{weeks} weeks, ₹{price} a month</p>
    </article>
  );
}

export default function App() {
  return (
    <main>
      <Course name="Python" weeks={12} price={1500} />
      <Course name="Web" weeks={16} price={2000} />
      <Course name="SQL" weeks={6} price={900} />
    </main>
  );
}
%%
.card { border: 1px solid #dfe7e8; border-radius: 14px; padding: 16px; margin-bottom: 10px; }
.card h3, .card p { margin: 0; }
%%
see SQL
see 16 weeks, ₹2000
```

Text goes in quotation marks, everything else in curly brackets. React collects all of it into *one* object and hands it to your function. `{ name, weeks, price }` in the brackets is the unpacking from chapter 3.

| You write | It gets |
|---|---|
| `weeks="12"` | The text "12" |
| `weeks={12}` | The number 12 |
| `open` | `true` |
| `tags={["new", "evening"]}` | A list |
| `onSave={save}` | A function |
| `{...course}` | Every field of the object as a prop of its own |

## If something is missing
```app
function Avatar({ name, size = 48, color = "#006d6d" }) {
  return (
    <span className="face" style={{ width: size, height: size, background: color }}>
      {name[0]}
    </span>
  );
}

export default function App() {
  return (
    <>
      <Avatar name="Asha" />
      <Avatar name="Kabir" size={72} />
      <Avatar name="Diya" color="#a14a08" />
    </>
  );
}
%%
.face { display: inline-grid; place-items: center; border-radius: 50%; color: white; font-weight: 700; margin-right: 10px; vertical-align: middle; }
%%
see AKD
```

## What stands in between: children
Whatever you write between the opening and closing tag arrives as `children`. The component is a frame, and *you* decide on the picture:

```app
function Card({ title, children }) {
  return (
    <section className="card">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

export default function App() {
  return (
    <>
      <Card title="Fees">
        <p>Due on Monday: <b>₹1,500</b></p>
      </Card>
      <Card title="Next class">
        <ul><li>Loops</li><li>Lists</li></ul>
      </Card>
    </>
  );
}
%%
.card { border: 1px solid #dfe7e8; border-radius: 14px; padding: 16px; margin-bottom: 12px; }
.card h3 { margin: 0 0 6px; } .card p, .card ul { margin: 0; }
%%
see Due on Monday
see Loops
```

`Card` knows nothing about fees. That's why you can use it everywhere. Whenever a component gets its seventh switch, `showFooter`, `isSmall`, `withIcon`..., ask yourself: wouldn't `children` have been enough?

## Reading only
Your father gives you a letter for your uncle. You may read it, you may carry it. You may not cross things out. If something has to change, you go back and *ask*.

Props flow **from top to bottom**, and the child never changes them:

```jsx
function Price({ price }) {
  price = price * 0.9;                 // Don't
  const reduced = price * 0.9;         // Do: something new from it
  return <p>₹{reduced}</p>;
}
```

"And how does a child tell its parent something?" The parent gives it a function: "Call me on this number." You know it, that's a callback:

```app
import { useState } from "react";

function Tea({ name, onOrder }) {
  return <button onClick={() => onOrder(name)}>{name}</button>;
}

export default function App() {
  const [last, setLast] = useState("nothing yet");
  return (
    <>
      <Tea name="Masala" onOrder={setLast} />
      <Tea name="Ginger" onOrder={setLast} />
      <p>Ordered: <b>{last}</b></p>
    </>
  );
}
%%
%%
see nothing yet
click Ginger
see Ordered: Ginger
```

Data goes down, calls go up. If you've understood this sentence, you've understood how every React app is built, even the biggest.

::: class
In a hospital the doctor writes on the chart, and the nurse reads it. She doesn't change the dose. If something seems wrong, she calls. It isn't mistrust. It's so that everybody can rely on *one* place being right.
:::

::: mistake
Passing something through five floors that nobody in between needs. It's called *prop drilling*. Two or three floors are fine. After that there are `children`, and context in chapter 28.
:::

### A "stupid" question: what's the difference between a prop and an argument?
None. A component is a function, and props are its arguments, all in one object. `<Course name="SQL" />` is nearly the same as `Course({ name: "SQL" })`. Only React does the calling.

## Check yourself
::: ask What is the difference between n="5" and n={5}?
The first is text, the second a number. `"5" + 1` is "51".
:::
::: ask What are children?
Everything between the opening and closing tag of a component.
:::
::: ask A child wants to change something of the parent. How?
The parent passes a function down, and the child calls it.
:::
::: ask Interview: why are props read-only?
So that data has one owner. If children could change it, nobody would know any more where a value came from, and parent and child would show different things.
:::
::: try Build a `Button` with `kind` (solid or quiet), `children`, and whatever else a real button can take.
You'll need the collecting dots: `{ kind = "solid", children, ...rest }`.
:::

::: remember
Data down, calls up. Read, don't write. And before the seventh switch: `children`.
:::
