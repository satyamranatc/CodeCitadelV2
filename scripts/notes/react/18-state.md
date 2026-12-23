# State: The Memory
part: Stage 3: State and hooks
> useState, snapshots, batching, and why a normal variable isn't enough.
---
## The friend who forgets everything
Imagine a friend who wakes up every morning and has forgotten yesterday. He's clever, he's kind, but he always starts from zero. So he carries a *notebook*. In the evening he writes something in, in the morning he reads it.

A component is this friend. Each time it's drawn, the function runs from the top, and all its variables are new. Let's look at it without a notebook:

```app
export default function App() {
  let count = 0;
  return (
    <>
      <p>Count: {count}</p>
      <button onClick={() => { count = count + 1; console.log(count); }}>One more</button>
    </>
  );
}
%%
%%
click One more
click One more
see Count: 0
```

Press as often as you like. Nothing. Two things are missing: the number isn't *remembered*, and nobody told React that it should draw again.

## useState does both
```app
import { useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);
  return (
    <>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>One more</button>
    </>
  );
}
%%
%%
click One more
click One more
see Count: 2
```

@art lines
{"title":"const [count, setCount] = useState(0)","rows":[["useState(0)","A page in the notebook. At the very first time it says 0"],["count","What stands there today"],["setCount","Write something new, and wake me up again"]]}
Remember and draw again. That's the whole secret of state.
@end

Each component has its *own* notebook, even if it's the same stamp:

```app
import { useState } from "react";

function Counter({ name }) {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + 1)}>{name}: {n}</button>;
}

export default function App() {
  return <><Counter name="Tea" /><Counter name="Coffee" /></>;
}
%%
%%
click Tea: 0
click Tea: 1
see Tea: 2
see Coffee: 0
```

## The photo
Now the most important idea of the whole course. Guess before you press: what does it say after *one* click?

```app
import { useState } from "react";

export default function App() {
  const [n, setN] = useState(0);
  function three() {
    setN(n + 1);
    setN(n + 1);
    setN(n + 1);
  }
  return <><p>n is {n}</p><button onClick={three}>Three at once</button></>;
}
%%
%%
click Three at once
see n is 1
```

One! Why? Each drawing is a **photo**. In this photo, `n` is 0, for ever. So you said three times: "Write down 0 + 1." `setN` doesn't change the photo. It orders a *new* one.

That's why `const [n, setN]` can be a `const`. In one photo, n never changes.

The way out: don't say *which number*, say *what to do*:

```app
import { useState } from "react";

export default function App() {
  const [n, setN] = useState(0);
  function three() {
    setN((old) => old + 1);
    setN((old) => old + 1);
    setN((old) => old + 1);
  }
  return <><p>n is {n}</p><button onClick={three}>Three at once</button></>;
}
%%
%%
click Three at once
see n is 3
```

**If the new value depends on the old one, hand over a recipe.** With that you're always on the safe side.

And one more thing you've seen in passing: three calls, but only *one* new drawing. React collects first, and draws afterwards. This is called **batching**. A waiter doesn't run to the kitchen after every dish either.

## Lists and objects: a new sheet
```app
import { useState } from "react";

export default function App() {
  const [user, setUser] = useState({ name: "Asha", city: "Indore" });
  return (
    <>
      <p>{user.name} lives in {user.city}</p>
      <button onClick={() => { user.city = "Pune"; setUser(user); }}>Write on the wall</button>
      <button onClick={() => setUser({ ...user, city: "Pune" })}>New sheet</button>
    </>
  );
}
%%
%%
click Write on the wall
see lives in Indore
click New sheet
see lives in Pune
```

The first one changes the old object. React looks: "The same box? Then nothing's new", and goes back to sleep.

## What belongs in the notebook?
As little as possible. If you can *work something out*, don't write it down:

```jsx
const [items, setItems] = useState([]);
const [total, setTotal] = useState(0);                 // Don't: now two things can disagree

const total = items.reduce((s, i) => s + i.price, 0);  // Do: always right
```

::: class
You write your date of birth in your documents, not your age. The age would be wrong every year. What can be worked out is never written down.
:::

::: mistake
`setCount(5); console.log(count);` and the old number appears. That isn't a delay. You're holding the old photo in your hand. The new one only comes with the next drawing.
:::

### A "stupid" question: why the strange square brackets?
`useState` gives a list of two things, and you unpack it. With a list you may choose the names yourself. With an object everyone would be called `state`, and with the second one you'd already have a problem.

## Check yourself
::: ask What does a set function do?
It stores the new value and asks React to draw the component again. The variable in the current photo stays as it is.
:::
::: ask When setN(old => old + 1)?
Whenever the new value depends on the old one.
:::
::: ask Why doesn't user.name = "x"; setUser(user) work?
It's the same object. React compares and sees no difference.
:::
::: ask Interview: state or props?
Props come from the parent, and the component only reads them. State belongs to the component itself, and it may change it. Both together decide the picture.
:::
::: try Now build the chai counter from chapter 8 again: price, a warning from ten cups, reset. Put both versions side by side.
How many `useState` do you need? If it's more than one, read the paragraph about the date of birth again.
:::

::: remember
Notebook and bell. Every drawing is a photo. A recipe if it depends on the old one. And whatever can be worked out isn't written down.
:::
