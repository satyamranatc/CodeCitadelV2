# Effects
part: Stage 3: State and hooks
> useEffect: talking to the world outside React, cleaning up, and when you don't need it.
---
## Switch on the light, switch off the light
You come into a room and switch on the light. You leave, you switch it off. If everybody only switches on, the bill gets high, and no one knows why.

A component comes onto the page and leaves it again. Sometimes it has to start something *outside*: a clock, a connection, the title in the tab. That's an **effect**. And whoever starts something tidies it up.

## What's "outside"?
Up to now everything stayed in React's world: props, state, picture. A calculator. The outside is everything React doesn't know: a timer, `document.title`, a WebSocket, a map from another library.

```app
import { useEffect, useState } from "react";

function Clock() {
  const [s, setS] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setS((old) => old + 1), 1000);
    return () => clearInterval(id);
  }, []);

  return <p>Here for {s} seconds</p>;
}

export default function App() {
  const [on, setOn] = useState(true);
  return (
    <>
      <button onClick={() => setOn(!on)}>{on ? "Send away" : "Bring back"}</button>
      {on && <Clock />}
    </>
  );
}
%%
%%
wait 1100
see Here for 1 seconds
click Send away
not Here for
```

@art lines
{"title":"useEffect(() => { … return () => { … } }, [])","rows":[["The function","After drawing: switch on the light"],["What it returns","Before the next time, and on leaving: switch it off"],["The list at the end","When does it have to happen again?"]]}
Setup, cleanup, and the reason to start again.
@end

Without the `clearInterval`, the timer would go on running although nobody's there any more. Press ten times, ten clocks. That's a **memory leak**, a light that's on in an empty house.

## The list at the end
| | When does the effect run? |
|---|---|
| `[]` | Once, when the component appears |
| `[room]` | At the beginning, and whenever `room` has changed |
| no list | After *every* drawing. Nearly always a mistake |

```app
import { useEffect, useState } from "react";

export default function App() {
  const [room, setRoom] = useState("Python");
  const [log, setLog] = useState([]);

  useEffect(() => {
    setLog((l) => [...l, `into ${room}`]);
    return () => setLog((l) => [...l, `out of ${room}`]);
  }, [room]);

  return (
    <>
      <button onClick={() => setRoom("Python")}>Python</button>
      <button onClick={() => setRoom("Web")}>Web</button>
      <p>{log.join(" → ")}</p>
    </>
  );
}
%%
%%
see into Python
click Web
see into Python → out of Python → into Web
```

First out of the old room, then into the new one. This is how you imagine a chat that changes rooms.

**The list isn't a wish.** You don't write in what you'd *like*. You write in everything the effect uses from the component. The linter knows better than you do, believe it. Why, you'll see in chapter 23.

## You often don't need it
Most effects in beginners' code are unnecessary. Two questions first:

**Can I work it out?** Then no effect:

```jsx
// Don't: draws twice, and is wrong for a moment
const [full, setFull] = useState("");
useEffect(() => setFull(`${first} ${last}`), [first, last]);

// Do
const full = `${first} ${last}`;
```

**Does it happen because somebody pressed something?** Then it belongs in the event:

```jsx
// Don't: "when bought is true, send the order"
useEffect(() => { if (bought) sendOrder(); }, [bought]);

// Do
function buy() { sendOrder(); }
```

An effect is for one thing: *"As long as I'm on the page, something outside should be as I am."* Connected. Listening. Counting along.

::: class
A good guest does two things without being asked: he says hello when he comes, and he puts his chair back when he goes. Bas, that's useEffect.
:::

::: mistake
`useEffect(() => { setN(n + 1); })` without a list. Draw, effect, set, draw, effect, set... The fan of your laptop will tell you. The console says *Maximum update depth exceeded*.
:::

### A "stupid" question: why does my effect run twice at the beginning?
StrictMode, the strict trainer. In development he does: in, out, in again. If your effect tidies up properly, you don't notice anything. If something breaks, a cleanup is missing. Be thankful to him, and don't throw him out.

## The life of a component
Older books and interviews call it **lifecycle**:

| Moment | Then | Now |
|---|---|---|
| It appears (mount) | `componentDidMount` | `useEffect(…, [])` |
| It changes (update) | `componentDidUpdate` | `useEffect(…, [x])` |
| It leaves (unmount) | `componentWillUnmount` | The function returned |

But don't think in moments. Think: "What should be connected with what?" Then the moments come by themselves.

## Check yourself
::: ask When does the cleanup function run?
Before the effect runs again, and when the component leaves the page.
:::
::: ask What does an empty list mean?
The effect depends on nothing. It runs once when the component appears, and the cleanup once when it leaves.
:::
::: ask first and last are in the state. Where does the full name belong?
Nowhere. It's worked out while drawing.
:::
::: ask Interview: what is useEffect for?
To keep a component in step with something outside React: timers, subscriptions, browser functions. With a cleanup. Not for values that can be worked out, and not for reactions to clicks.
:::
::: try Build a stopwatch: start, stop, back to zero.
Which state does the effect depend on? And what happens when you press start twice? If it then runs faster, you know what's missing.
:::

::: remember
Switch on, switch off. The list is the truth, not a wish. And first ask: do I need one at all?
:::
