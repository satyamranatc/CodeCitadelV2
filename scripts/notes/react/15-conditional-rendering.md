# Showing or Not Showing
part: Stage 2: First steps in React
> if, ternary and &&: one page that looks different depending on what is true.
---
## The shop with one shutter
A shop has one front. In the morning there's a sign, "Open". At night the shutter's down. During Diwali there's a garland. It's always the *same* shop. You don't build three. You ask in the morning: what's true today?

React has no command for this. It's the JavaScript you already know.

## Whole different pages: if
```app
import { useState } from "react";

function Welcome({ user }) {
  if (!user) return <p>Please log in.</p>;
  return <p>Good to see you, {user}.</p>;
}

export default function App() {
  const [user, setUser] = useState(null);
  return (
    <>
      <Welcome user={user} />
      <button onClick={() => setUser(user ? null : "Asha")}>
        {user ? "Log out" : "Log in"}
      </button>
    </>
  );
}
%%
%%
see Please log in
click Log in
see Good to see you, Asha
click Log out
see Please log in
```

An `if` with a `return` at the *very top* gets rid of the special cases. After that you only have to think about the normal one. That's called an **early return**, and it makes long components readable.

## This or that: ternary
Above, on the button: `{user ? "Log out" : "Log in"}`. As soon as you've nested two of them, stop. Nobody can read that:

```jsx
{a ? <X /> : b ? <Y /> : c ? <Z /> : null}   // Don't
```

Better put it into a variable before the `return`, with a normal `if`.

## There or not: &&
```app
import { useState } from "react";

export default function App() {
  const [mails, setMails] = useState(2);
  return (
    <>
      <p>Inbox {mails > 0 && <b className="dot">{mails} new</b>}</p>
      <button onClick={() => setMails(mails + 1)}>Get one</button>
      <button onClick={() => setMails(0)}>Read all</button>
    </>
  );
}
%%
.dot { background: #006d6d; color: white; border-radius: 99px; padding: 2px 10px; font-size: 0.875rem; }
%%
see 2 new
click Read all
not new
```

"If there are any, *and then* show the badge."

## The zero that nobody ordered
Do you remember chapter 1? `0` is a "no", but React *shows* it:

```app
export default function App() {
  const items = [];
  return (
    <>
      <p>Left: {items.length && <b>There's something</b>}</p>
      <p>Right: {items.length > 0 && <b>There's something</b>}</p>
    </>
  );
}
%%
%%
see Left: 0
```

There's a lonely 0 on the left. `0 && …` gives 0, and 0 is a number, and numbers are shown. You'll find this zero on real websites, once you know it. Always write a real question: `> 0`.

## Four faces of a list
A list from a server isn't simply "there". It has four faces, and here they are all together:

```app
import { useState } from "react";

function Courses({ state, list }) {
  if (state === "loading") return <p className="soft">One moment…</p>;
  if (state === "error") return <p className="bad">That didn't work. Are you online?</p>;
  if (list.length === 0) return <p>No courses yet. Shall we look for one?</p>;
  return <ul>{list.map((c) => <li key={c}>{c}</li>)}</ul>;
}

export default function App() {
  const [face, setFace] = useState("loading");
  const list = face === "full" ? ["Python", "SQL"] : [];
  return (
    <>
      {["loading", "error", "empty", "full"].map((f) => (
        <button key={f} onClick={() => setFace(f)}>{f}</button>
      ))}
      <Courses state={face} list={list} />
    </>
  );
}
%%
.soft { color: #5b6b6b; } .bad { color: #a3211a; }
%%
see One moment
click error
see Are you online
click empty
see No courses yet
click full
see Python
```

Beginners build the fourth one. Professionals begin with the other three.

::: class
A good host thinks beforehand: what if nobody comes? What if twice as many come? What if the light goes out? The dinner itself is the easy part.
:::

::: mistake
Hiding with CSS what isn't allowed to be seen: `<AdminPanel style={{ display: "none" }} />`. It's still there, and F12 shows it to anyone. What isn't meant for somebody must never be sent to them at all.
:::

### A "stupid" question: is the component gone, or only invisible?
Really gone. If it comes back, it's a *new* one and has forgotten everything, also what somebody typed in. Sometimes you want exactly that. If not, the memory has to live further up: chapter 20.

## Check yourself
::: ask Why is there suddenly a 0 on your page?
`list.length && …` gives 0, and React shows numbers. Write `list.length > 0 && …`.
:::
::: ask What does an early return give you?
Special cases are dealt with at the top, and the rest is only the normal case.
:::
::: ask Which four states does a list from a server have?
Loading, error, empty, full.
:::
::: ask Interview: how do you show something conditionally in React?
With plain JavaScript: `if` with an early return, a ternary for two choices, `&&` for there or not. For more, a variable before the `return`.
:::
::: try Build a traffic light: one button switches from red to green to yellow. For each one there's a sentence.
Don't write three ternaries. An object `{ red: "Wait", … }` is the more elegant way.
:::

::: remember
One shop, many mornings. Special cases first, out with them. And never `length &&`, always `length > 0 &&`.
:::
