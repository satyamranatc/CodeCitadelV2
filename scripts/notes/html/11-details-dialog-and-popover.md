# Open, Close, Pop Up
part: Talking to the reader
> Accordions, menus and dialogs that the browser already knows, with little or no JavaScript.
---
In an old house, somebody has built his own switch for every lamp. One you turn, one you press, one you pull. Each of them works, but every guest stands in the dark for a while. In a new house, all switches are alike, and nobody thinks about them. The browser has such ready-made switches. Learn them before you build your own.

## Things you no longer have to build
Ten years ago a FAQ that opens needed a library. Today it's two elements. The browser brings the keyboard, the focus and the right words for screen readers.

## details: an accordion
```live
<details name="faq" open>
  <summary>Can I pay in parts?</summary>
  <p>Yes, in three parts.</p>
</details>
<details name="faq">
  <summary>Do I need a laptop?</summary>
  <p>It helps, but we have some here.</p>
</details>
%%
details { border: 1px solid #cfdadd; border-radius: 12px; padding: 12px 16px; margin-bottom: 8px; }
summary { cursor: pointer; font-weight: 600; }
details[open] summary { color: #006666; }
```

Both have the same `name`, so opening one closes the other. Without `name` they're independent. When you search the page with Ctrl and F, Chrome even finds words in closed ones and opens them.

::: class
`summary` is the lid with a label, `details` is the box. Without a label, the browser writes "Details" on it.
:::

## dialog: a real window on top
```html
<button type="button" id="open">Delete account</button>

<dialog id="sure" aria-labelledby="sure-title">
  <h2 id="sure-title">Delete your account?</h2>
  <p>This can't be undone.</p>
  <form method="dialog">
    <button value="no" autofocus>Keep it</button>
    <button value="yes">Delete</button>
  </form>
</dialog>

<script>
  const box = document.querySelector("#sure");
  document.querySelector("#open").onclick = () => box.showModal();
  box.onclose = () => { if (box.returnValue === "yes") { /* delete it */ } };
</script>
```

This is what `showModal()` gives you for free:

- Everything behind it can't be clicked, and Tab stays inside.
- Escape closes it, and the focus goes back to where it was.
- It always lies on top, whatever `z-index` the others have.
- `::backdrop` in CSS is the dark curtain behind it.

`<form method="dialog">` sends nothing. It closes the window and remembers which button was pressed.

This is how it looks when it's open:

```live h=250
<dialog open>
  <h2>Delete your account?</h2>
  <p>This can't be undone.</p>
  <button>Keep it</button> <button class="red">Delete</button>
</dialog>
%%
body { background: #dfe6e8; }
dialog { border: 0; border-radius: 16px; padding: 20px; max-width: 280px; box-shadow: 0 16px 40px rgb(0 0 0 / 0.2); }
h2 { margin: 0; font-size: 1.15rem; }
button { font: inherit; padding: 8px 14px; border-radius: 8px; border: 1px solid #9fb0b6; background: white; }
.red { background: #b3261e; color: white; border-color: #b3261e; }
```

## popover: menus and hints without JavaScript
```live h=190
<button popovertarget="menu">My account</button>
<div id="menu" popover>
  <a href="#p">Profile</a>
  <a href="#s">Settings</a>
</div>
%%
button { font: inherit; padding: 10px 16px; border-radius: 8px; border: 1px solid #9fb0b6; background: white; cursor: pointer; }
[popover] { inset: 68px auto auto 16px; margin: 0; border: 1px solid #cfdadd; border-radius: 12px; padding: 8px; box-shadow: 0 10px 24px rgb(0 0 0 / 0.12); }
[popover] a { display: block; padding: 8px 14px; color: #1f2937; }
```

Press the button, then press beside the menu. It closes by itself, also with Escape. The button names the box with `popovertarget`, and that's all.

| You need | Take |
|---|---|
| Text that opens and closes in the page | `details` |
| A question that must be answered first | `dialog` with `showModal()` |
| A menu, a hint, a small card | `popover` |

::: mistake
Opening a dialog with the attribute `open`, or with `show()`, and wondering why the page behind can still be clicked. Only `showModal()` makes it a real modal window.
:::

## Two small useful ones
```live
<p>Upload <progress value="70" max="100">70%</progress></p>
<p>Space used <meter min="0" max="10" low="4" high="8" optimum="2" value="9">9 of 10 GB</meter></p>
```

`progress` is for a job that's running. `meter` is for a value in a known range, and it changes its colour when it gets bad.

### A "stupid" question: my own menu made of a div works too. Isn't that the same?
For you with the mouse, yes. Now close it with Escape, open it with the keyboard, and let a screen reader say what it is. You'll need fifty lines of JavaScript for what comes free here.

## Check yourself
::: ask How do you make sure that only one FAQ is open at a time?
Give all `details` the same `name`.
:::
::: ask What does showModal() do that a div with position: fixed doesn't?
It blocks the page behind, keeps the focus inside, closes with Escape, and lies above everything.
:::
::: ask Does a popover need JavaScript?
Not for opening and closing. `popovertarget` on the button is enough.
:::
::: ask Interview: how did you build your modal?
With the `dialog` element and `showModal()`. Focus, Escape and the top layer come from the browser. I add a heading with `aria-labelledby`, and put the focus on the harmless button.
:::
::: try Rebuild the FAQ of a website you know, with details and name.
Then open and close it with Tab and Enter only.
:::

::: remember
First look whether the browser can already do it. What it brings along works with the keyboard and for everyone.
:::
