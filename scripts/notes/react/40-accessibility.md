# Accessible React
part: Stage 5: Modern React
> The keyboard, focus and announcements: what a single-page app breaks, and how you put it right.
---
## The lift that says nothing
You're blindfolded in a lift. The door opens. Which floor? Nobody says. You stand there and don't know whether you've arrived. In a good lift a voice says: "Second floor."

When a normal website changes the page, the browser reads out the new title. A React app swaps everything *silently*. Somebody who can't see presses "Courses", and hears... nothing. We've built a lift without a voice. In this chapter we give it one.

(The basics, labels, buttons, contrast, are in the HTML and CSS notes. Here comes what's special about React.)

## 1. After changing the page
```jsx
function Page({ title, children }) {
  const heading = useRef(null);
  useEffect(() => { heading.current.focus(); }, [title]);
  return (
    <>
      <title>{`${title} · Prime`}</title>
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      {children}
    </>
  );
}
```

The focus jumps to the new heading, and the reader reads it out. `tabIndex={-1}` means: can be focused by code, but not with Tab. And `<title>` directly in the component has worked since React 19: it wanders up into the `head` by itself.

## 2. Saying what's happening
```app
import { useState } from "react";

export default function App() {
  const [items, setItems] = useState(["Pen", "Book"]);
  const [say, setSay] = useState("");

  function remove(name) {
    setItems(items.filter((i) => i !== name));
    setSay(`${name} removed. ${items.length - 1} left.`);
  }

  return (
    <>
      <ul>{items.map((i) => <li key={i}>{i} <button onClick={() => remove(i)} aria-label={`Remove ${i}`}>×</button></li>)}</ul>
      <p role="status">{say}</p>
    </>
  );
}
%%
%%
click Remove Pen
see Pen removed. 1 left.
```

`role="status"` is the voice in the lift: whatever appears in there is read out, politely, when there's a pause. `role="alert"` interrupts at once, only for real errors.

The box has to be there *from the beginning*, empty. If it appears together with the text, many readers miss it.

Also look at the `×`: a reader would say "multiplication sign, button". With `aria-label` it's "Remove Pen". And with ten rows, not ten times just "Remove".

## 3. Where does the focus go when something disappears?
You've deleted a row with the keyboard. The button you were on doesn't exist any more. The focus falls to the very top, and you begin again from zero. Give it a new place: the next row, or the heading of the list.

| It happens | Focus goes |
|---|---|
| A dialog opens | Into it |
| It closes | Back to the button that opened it |
| A row disappears | To the next, or the heading |
| A form has mistakes | To the first wrong field |

With a dialog, the element `<dialog>` with `showModal()` does the first two for you:

```app
import { useRef } from "react";

export default function App() {
  const box = useRef(null);
  return (
    <>
      <button onClick={() => box.current.showModal()}>Delete the course</button>
      <dialog ref={box} aria-labelledby="t">
        <h3 id="t">Delete "Python"?</h3>
        <p>24 students lose their notes.</p>
        <button onClick={() => box.current.close()}>Keep it</button>
        <button onClick={() => box.current.close()}>Delete</button>
      </dialog>
      <p>Try it with Tab, Enter and Escape only.</p>
    </>
  );
}
%%
dialog { border: 0; border-radius: 16px; padding: 22px; } dialog::backdrop { background: rgb(15 25 25 / 0.45); }
body { min-height: 260px; }
%%
click Delete the course
see 24 students
click Keep it
```

## 4. Take what's finished
A menu with arrow keys, a search field with suggestions, a date picker: getting them right takes weeks. Use libraries *without a look of their own*, such as Radix, React Aria or Base UI. They bring the behaviour, you bring the CSS. shadcn/ui is built on top of that.

## 5. Checking
1. **Put away the mouse** and go through the most important path.
2. **eslint-plugin-jsx-a11y** complains while you're writing.
3. **Lighthouse or axe** in the browser.
4. **Once with a voice:** VoiceOver on the Mac with Cmd F5, NVDA on Windows. Five minutes change the way you build.

::: mistake
`<div onClick={…}>`. It comes up in *every* list of mistakes, because it keeps coming up in every project. A `button` can do focus, Enter, space, and says what it is. For free.
:::

::: class
Good stairs have a handrail. Most people never touch it. Whoever needs it needs it badly. And on a rainy day, with two bags, suddenly that's you.
:::

### A "stupid" question: how do I know what a screen reader says?
Listen to it. Really. Turn it on, close your eyes, press Tab. After a minute you'll hear for yourself which of your buttons are called "button, button, button".

## Check yourself
::: ask What does a single-page app break compared with a normal page?
When the page changes, nothing's announced, and the focus stays on something that may no longer be there.
:::
::: ask What's the difference between role="status" and role="alert"?
`status` waits politely, `alert` interrupts immediately.
:::
::: ask Where does the focus belong after a dialog closes?
On the element that opened it.
:::
::: ask Interview: how do you make a React app accessible?
Real HTML elements first. Move the focus when the page changes, in dialogs, and after deleting. Announce changes with live regions. For complicated widgets, tested headless libraries. Then check with the keyboard, axe, and a real screen reader.
:::
::: try Operate your last project for five minutes with the keyboard only. Write down every place where you don't know where you are.
Those are your next three tasks.
:::

::: remember
Give the lift a voice. Never leave the focus standing in the void. And try it yourself, with your eyes closed.
:::
