# Refs
part: Stage 3: State and hooks
> useRef: a pocket that React doesn't look into, and a hand on a real element.
---
## The note in your pocket
The notebook, the state, is open on the table. Whenever you write something in, everybody looks up. But some things are only for you: a number you need in a moment. You write it on a piece of paper and put it in your *pocket*. Nobody looks up.

That's a **ref**: remembers, but doesn't ring.

```app
import { useRef, useState } from "react";

export default function App() {
  const [shown, setShown] = useState(0);
  const pocket = useRef(0);

  return (
    <>
      <p>State: {shown}</p>
      <button onClick={() => { pocket.current = pocket.current + 1; }}>Into the pocket</button>
      <button onClick={() => setShown(pocket.current)}>Show me</button>
    </>
  );
}
%%
%%
click Into the pocket
click Into the pocket
click Into the pocket
see State: 0
click Show me
see State: 3
```

Press three times on "Into the pocket". Nothing to see. But it did count.

| | State | Ref |
|---|---|---|
| Survives a new drawing | Yes | Yes |
| Causes a new drawing | Yes | No |
| Changed with | `setX(…)` | `ref.current = …` |
| For | What can be *seen* | What only the code needs |

The rule: **if it appears on the screen, it's state.**

## A hand on the real thing
Usually you say what it should look like, and the painter does it. But some things can't be described as a picture: "Put the cursor *there*." "Scroll *down*." "Play *now*." For that you need the element itself:

```app
import { useRef, useState } from "react";

export default function App() {
  const field = useRef(null);
  const [items, setItems] = useState(["Milk"]);

  function add(e) {
    e.preventDefault();
    const text = field.current.value.trim();
    if (text) setItems([...items, text]);
    field.current.value = "";
    field.current.focus();
  }

  return (
    <form onSubmit={add}>
      <input ref={field} aria-label="Thing" placeholder="What do we need?" />
      <button>Add</button>
      <p>{items.join(", ")}</p>
    </form>
  );
}
%%
%%
type Thing=Tea
click Add
see Milk, Tea
```

After adding, the cursor is back in the field. You can type on without reaching for the mouse. Small things like this make an app feel *good*.

`ref={field}` means: "When this element is on the page, put it into `field.current`." Before the first drawing it says `null`. So don't use it while drawing, only in events and effects.

## Remembering a timer
```app
import { useRef, useState } from "react";

export default function App() {
  const [text, setText] = useState("");
  const [saved, setSaved] = useState("nothing yet");
  const timer = useRef(null);

  function type(e) {
    const value = e.target.value;
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaved(value), 600);
  }

  return (
    <>
      <input aria-label="Note" value={text} onChange={type} placeholder="Write something" />
      <p>Saved: {saved}</p>
    </>
  );
}
%%
%%
type Note=He
type Note=Hello
see Saved: nothing yet
see Saved: Hello
```

It only saves when you pause. That's called **debouncing**. The timer's number doesn't interest anyone on the screen, so it goes in the pocket.

## Handing a ref to your own component
Since React 19, `ref` is a normal prop:

```jsx
function Field({ label, ref, ...rest }) {
  return <label>{label} <input ref={ref} {...rest} /></label>;
}
```

In older code you'll find `forwardRef(...)` for this. It means the same.

::: class
A theatre director works with words: "You enter from the left, sad." Only sometimes does he get up on the stage and push somebody 20 cm to the side. If he does that all the time, nobody needs a script any more.
:::

::: mistake
Going around React with a ref: `ref.current.textContent = "New"`. Now two painters are painting the same wall. At the next drawing React paints over yours. Focus, scrolling, measuring, playing: yes. Content: never.
:::

### A "stupid" question: why .current?
The box has to stay the same, so that everybody who has it sees the same thing. Only the content may change. So a box with one compartment, and that's called `current`.

## Check yourself
::: ask When a ref, when state?
State if it can be seen on the page. A ref if only the code needs it: timer ids, elements, the last value.
:::
::: ask What is ref.current before the first drawing?
The starting value, so usually `null`. The element isn't there yet.
:::
::: ask What is debouncing?
Only doing something when nothing new has come for a moment, for example searching after a pause in typing.
:::
::: ask Interview: what is useRef for?
To keep a value between renders without causing one, and to reach a DOM element, for focus, scrolling or measuring.
:::
::: try Build a chat that scrolls to the last message with each new one.
A ref on the end, an effect with the list, `scrollIntoView()`. For experts: *not* scroll if somebody's just reading further up.
:::

::: remember
A pocket: remembers, doesn't ring. Seen is state. And a hand on the element only for what can't be painted.
:::
