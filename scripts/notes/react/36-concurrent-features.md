# Keeping It Smooth
part: Stage 5: Modern React
> useTransition, useDeferredValue and useId: urgent things first, and the rest when there's time.
---
## The ambulance
On a road there are ordinary cars, and there's an ambulance. When it comes, the others move aside. They haven't been cancelled. They only drive on afterwards.

For a long time React knew no ambulances. If a large drawing was under way, everything waited, including the letter you'd just typed. With **concurrent rendering** React can interrupt, let the urgent thing through, and then go on, or throw away what's out of date.

Urgent is what people *feel*: typing, pressing. Not urgent: the 5,000 results below.

## useDeferredValue: this one may come later
```app
import { memo, useDeferredValue, useState } from "react";

const names = Array.from({ length: 200 }, (_, i) => `${["Asha", "Kabir", "Diya", "Rohan"][i % 4]} ${i + 1}`);

function SlowRow({ name }) {
  let work = 0;                           // each row works hard, on purpose
  for (let i = 0; i < 1_000_000; i++) work += Math.sqrt(i);
  return <li data-work={work}>{name}</li>;
}
const Results = memo(function Results({ search }) {
  const found = names.filter((n) => n.toLowerCase().includes(search.toLowerCase()));
  return <><p>{found.length} found</p><ul className="list">{found.map((n) => <SlowRow key={n} name={n} />)}</ul></>;
});

export default function App() {
  const [text, setText] = useState("");
  const late = useDeferredValue(text);
  return (
    <>
      <input aria-label="Search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type quickly here" />
      <div style={{ opacity: text === late ? 1 : 0.5 }}><Results search={late} /></div>
    </>
  );
}
%%
.list { height: 120px; overflow: auto; border: 1px solid #dfe7e8; border-radius: 12px; padding: 8px 28px; }
%%
see 200 found
type Search=diya
see 50 found
```

Type quickly. The field keeps up, although the list has a lot of work with each picture. `late` limps behind on purpose. While it isn't there yet, the list is paler: an honest sign.

It only works with `memo` (or the compiler). Otherwise the list would be drawn along with every letter anyway.

## useTransition: this change isn't urgent
```app
import { useState, useTransition } from "react";

const load = (tab) => new Promise((ok) => setTimeout(() => ok(`Everything about ${tab}`), 800));

export default function App() {
  const [text, setText] = useState("Everything about Python");
  const [pending, startTransition] = useTransition();

  const open = (tab) => startTransition(async () => {
    const t = await load(tab);
    startTransition(() => setText(t));
  });

  return (
    <>
      {["Python", "Web", "SQL"].map((t) => <button key={t} onClick={() => open(t)}>{t}</button>)}
      <p style={{ opacity: pending ? 0.5 : 1 }}>{text}{pending && " (a moment…)"}</p>
    </>
  );
}
%%
%%
click SQL
see Python (a moment…)
see Everything about SQL
```

The old content *stays* until the new one is there. No flash, no empty box. `pending` tells you that something's happening.

| | useTransition | useDeferredValue |
|---|---|---|
| You have | The place where it's *set* | Only the *value*, a prop for example |
| You say | "This change can wait" | "Give me a late version of it" |

**It doesn't make anything faster.** The work is the same. Only the *order* is better. And how it feels is what people call "fast".

## useId: a number that's right everywhere
A label needs the `id` of its field. If your component stands on the page twice, there'd be two fields with the same `id`. And `Math.random()` gives different numbers on the server and in the browser.

```app
import { useId } from "react";

function Field({ label, help }) {
  const id = useId();
  return (
    <p>
      <label htmlFor={id}>{label}</label><br />
      <input id={id} aria-describedby={`${id}-help`} /><br />
      <small id={`${id}-help`}>{help}</small>
    </p>
  );
}

export default function App() {
  return <><Field label="Mobile" help="Ten digits" /><Field label="Pin code" help="Six digits" /></>;
}
%%
%%
see Ten digits
```

Not for `key` in lists! There you need the id from the data.

::: class
A mother is cooking. The child falls down. She doesn't say "I'll just finish the dal". She turns down the flame, comforts, and goes on cooking. Nothing's burnt. That's concurrency: not more hands, but the right order.
:::

::: mistake
Putting the text field itself into a transition: `startTransition(() => setText(e.target.value))`. Then the typing isn't urgent any more, and it sticks. What the finger does is always urgent.
:::

### A "stupid" question: do I need this for my to-do app?
No. React is fast enough for it without anything. You need it when you *feel* that something sticks. Until then it's enough to know that there's an ambulance.

## Check yourself
::: ask What does useDeferredValue give you?
A version of the value that may lag behind while something more urgent is being drawn.
:::
::: ask Does useTransition make the work faster?
No. It can be interrupted, and urgent things go first. That's why it feels quicker.
:::
::: ask Why useId and not Math.random()?
It's the same on the server and in the browser, and stays the same with every drawing.
:::
::: ask Interview: what is concurrent rendering?
React can pause a render, do something more urgent first, and continue or discard it. You use it through transitions and deferred values, for example so that typing stays smooth while a large list is updated.
:::
::: try Take `useDeferredValue` out of the first example, in your own project, and type "diya" quickly. Then put it back.
Feel the difference with your fingers. No explanation can replace that.
:::

::: remember
The ambulance first. Not faster, but in the right order. And what the finger does is always urgent.
:::
