# Events
part: Stage 2: First steps in React
> When somebody clicks, types or sends: handing React a function, and what comes back.
---
## The bell at the door
You put up a bell. Then you go inside and do your work. You don't stand behind the door all day, listening. When it rings, you go.

An event handler is the bell: "When *this* happens, do *that*." You hand over the recipe. You don't cook yet.

```app
import { useState } from "react";

export default function App() {
  const [text, setText] = useState("Nobody has rung yet");

  function ring() {
    setText("Coming!");
  }

  return (
    <>
      <p>{text}</p>
      <button onClick={ring}>Ring the bell</button>
    </>
  );
}
%%
%%
click Ring the bell
see Coming!
```

`onClick={ring}`, without brackets. With brackets it would already ring while the door is being built.

## When you want to send something along
```app
import { useState } from "react";

export default function App() {
  const [sum, setSum] = useState(0);
  const add = (n) => setSum(sum + n);

  return (
    <>
      <p>In the box: <b>₹{sum}</b></p>
      <button onClick={() => add(10)}>₹10</button>
      <button onClick={() => add(50)}>₹50</button>
      <button onClick={() => add(100)}>₹100</button>
    </>
  );
}
%%
%%
click ₹50
click ₹100
see In the box: ₹150
```

`() => add(10)` is a small new recipe: "*then* call add with 10".

## The letter that comes with it
React hands your function a letter: the **event**. In it stands what has happened.

```app
import { useState } from "react";

export default function App() {
  const [word, setWord] = useState("");
  const [key, setKey] = useState("none");

  return (
    <>
      <input
        aria-label="Your name"
        placeholder="Your name"
        onChange={(event) => setWord(event.target.value)}
        onKeyDown={(event) => setKey(event.key)}
      />
      <p>Backwards: <b>{word.split("").reverse().join("")}</b></p>
      <p>Last key: {key}</p>
    </>
  );
}
%%
%%
type Your name=Asha
see ahsA
```

`event.target` is the element it happened on. `event.target.value` is what's in it.

| Event | When |
|---|---|
| `onClick` | Pressed, also with Enter on a button |
| `onChange` | With *every* letter. In plain JavaScript, only when leaving |
| `onSubmit` | A form is being sent |
| `onKeyDown` | A key goes down |
| `onFocus`, `onBlur` | Somebody comes into the field, leaves it |
| `onMouseEnter`, `onPointerDown` | Mouse, finger, pen |

## Forms: please don't reload
```app
import { useState } from "react";

export default function App() {
  const [names, setNames] = useState(["Asha"]);

  function add(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = new FormData(form).get("name").trim();
    if (!name) return;
    setNames([...names, name]);
    form.reset();
  }

  return (
    <form onSubmit={add}>
      <input name="name" aria-label="Name" />
      <button>Add</button>
      <p>{names.join(", ")}</p>
    </form>
  );
}
%%
%%
type Name=Kabir
click Add
see Asha, Kabir
```

Without `preventDefault()` the browser would reload the page, and everything would be gone. Put the function on the *form*, not on the button. Then the Enter key works too, by itself.

## Bubbles
```app
import { useState } from "react";

export default function App() {
  const [log, setLog] = useState([]);
  const say = (s) => setLog((old) => [...old, s]);

  return (
    <>
      <div className="card" onClick={() => say("card")}>
        Python
        <button onClick={() => say("heart")}>Heart</button>
        <button onClick={(e) => { e.stopPropagation(); say("quiet heart"); }}>Quiet heart</button>
      </div>
      <p>Heard: {log.join(", ")}</p>
    </>
  );
}
%%
.card { background: #e3f1f1; border-radius: 14px; padding: 16px; margin-bottom: 12px; }
%%
click Heart
see Heard: heart, card
click Quiet heart
see card, quiet heart
```

Press "Heart": two of them answer. With "Quiet heart" the bubble bursts at once.

::: mistake
A `<div onClick>` instead of a button. With the mouse it works. The keyboard doesn't get there, and a screen reader says nothing. If somebody can press it, it's a `<button>`.
:::

::: class
Give a waiter clear instructions. "When the guest at table four raises a hand, bring the bill." Not: "Bring the bill" - and he stands there with it before they've ordered. That's the whole difference between `() => bill()` and `bill()`.
:::

### A "stupid" question: handleClick or onClick?
A habit: the *function* is called `handleSomething`, the *prop* `onSomething`. `<Tea onOrder={handleOrder} />`. It isn't a must. But then everybody can see who's ringing and who's opening the door.

## Check yourself
::: ask What is event.target.value?
What's in the field where the event happened.
:::
::: ask Why onSubmit on the form instead of onClick on the button?
It catches the Enter key too, and the browser's own checks run first.
:::
::: ask What does e.stopPropagation() do?
Elements around it don't hear about the event any more.
:::
::: ask Interview: what's the difference between onClick={save} and onClick={save()}?
The first hands over the function, and it's called when pressed. The second calls it while drawing and hands over the result.
:::
::: try Build a dice: one button, a number from 1 to 6, and the list of all throws so far.
`Math.floor(Math.random() * 6) + 1`. Where does that line belong: into the component or into the event? Think about "pure".
:::

::: remember
Hang up the bell, don't ring it. The event is the letter. And what can be pressed is a button.
:::
