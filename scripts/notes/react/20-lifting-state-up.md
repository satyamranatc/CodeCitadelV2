# Sharing State
part: Stage 3: State and hooks
> When two components need the same thing: move it up to the parent, and hand down a phone number.
---
## Two notebooks, one appointment
You and your sister both write down when grandmother's train arrives. You: 6 o'clock. She rings the station, it's late: 8 o'clock. She writes it in *her* notebook. At six you're standing on the platform, alone.

Two copies of one truth. It always goes wrong, it's only a question of when. The answer is simple: *one* sheet on the fridge.

## The problem
```app
import { useState } from "react";

function Box({ title, text }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="box">
      <button onClick={() => setOpen(!open)} aria-expanded={open}>{title}</button>
      {open && <p>{text}</p>}
    </div>
  );
}

export default function App() {
  return (
    <>
      <Box title="Fees" text="₹1,500 a month." />
      <Box title="Timing" text="Every evening at seven." />
    </>
  );
}
%%
.box { border-bottom: 1px solid #dfe7e8; padding: 6px 0; } .box p { margin: 0 0 8px; }
%%
click Fees
click Timing
see ₹1,500
see at seven
```

Each has its own notebook. Now somebody says: "Only one should be open at a time." How is Fees to know that Timing was opened? It *can't*. They don't know each other.

## The fridge
So the answer belongs in the place both of them can see: their nearest common parent.

```app
import { useState } from "react";

function Box({ title, text, open, onToggle }) {
  return (
    <div className="box">
      <button onClick={onToggle} aria-expanded={open}>{title}</button>
      {open && <p>{text}</p>}
    </div>
  );
}

const QUESTIONS = [
  { title: "Fees", text: "₹1,500 a month." },
  { title: "Timing", text: "Every evening at seven." },
];

export default function App() {
  const [openOne, setOpenOne] = useState(null);
  return QUESTIONS.map((q) => (
    <Box
      key={q.title} {...q}
      open={openOne === q.title}
      onToggle={() => setOpenOne(openOne === q.title ? null : q.title)}
    />
  ));
}
%%
.box { border-bottom: 1px solid #dfe7e8; padding: 6px 0; } .box p { margin: 0 0 8px; }
%%
click Fees
see ₹1,500
click Timing
not ₹1,500
see at seven
```

@art flow
{"items":[["1. Take it out","The state leaves the child"],["2. Lift it up","To the nearest parent of all who need it"],["3. Hand it down","As a prop to read, plus a function to call"]]}
Data down, calls up. You know the sentence.
@end

`Box` is simpler now than before. It decides nothing any more, it only shows. And look at the state: not two times yes or no, but *one* question: "Which one is open?" With that, two at once is **impossible**. Good state makes wrong situations impossible, instead of forbidding them.

## One truth, two views
```app
import { useState } from "react";

function Field({ label, value, onChange }) {
  return <label>{label} <input type="number" value={value} onChange={(e) => onChange(e.target.value)} /></label>;
}

export default function App() {
  const [monthly, setMonthly] = useState("1500");
  return (
    <>
      <Field label="Month" value={monthly} onChange={setMonthly} />
      <Field label="Year" value={monthly === "" ? "" : monthly * 12} onChange={(y) => setMonthly(y === "" ? "" : String(y / 12))} />
    </>
  );
}
%%
input { width: 120px; }
%%
type Month=1000
see 12000
type Year=24000
see 2000
```

Two fields, one state. The year isn't stored, it's calculated. They can't disagree, whatever you do.

## Where does it belong?
1. Who shows it, or changes it? List all of them.
2. Find the nearest parent they share.
3. Put it *there*. Not higher.

As low as possible, as high as necessary. If you put everything into `App` "to be safe", every letter you type makes the whole page think.

::: class
The keys to the scooter hang where everybody who rides it passes by. Not in grandfather's safe, and not in one brother's pocket.
:::

::: mistake
Copying a prop into a state: `const [n, setN] = useState(props.price)`. That's the second notebook! The starting value counts only *once*. If the price changes above, the child still shows the old one. Use the prop directly.
:::

### A "stupid" question: isn't it a lot of work, handing everything up and down?
A little typing, yes. In return, when a value is wrong, you know exactly where to look. *One* place. In a big app that's worth more than any abbreviation. And if it goes through too many floors: chapter 28.

## Check yourself
::: ask What does "lifting state up" mean?
Moving the state to the nearest common parent, and handing it to the children as props and functions.
:::
::: ask Why is openOne better than two booleans?
"Both open" then doesn't exist at all as a possibility.
:::
::: ask What happens with useState(props.price) when the price changes?
Nothing. The starting value is only used the first time.
:::
::: ask Interview: how do two sibling components share data?
Through their common parent. It holds the state, gives the value to one and a function to change it to the other. For far-apart places there's context or a store.
:::
::: try A shop: on the left the list with "Add", on the right the basket with a total. Where does the basket's state live?
Draw the tree on paper first. Then an arrow down for data, and one up for calls.
:::

::: remember
One truth, one place. As low as possible, as high as necessary. And good state makes wrong things impossible.
:::
