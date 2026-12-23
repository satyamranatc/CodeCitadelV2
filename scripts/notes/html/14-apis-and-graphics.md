# Drawing, Data and Memory
part: A page that works for all
> SVG, canvas, data attributes, templates, and storage in the browser: where HTML meets JavaScript.
---
Until now your page was a printed letter: beautifully written, but it stays as it is. Now somebody asks: can it also *draw*? Can it remember who I am? Can it know that I'm in Indore? Yes. Here HTML opens the door, and JavaScript walks through. If you don't know JavaScript yet, read this one like a map of a country you'll visit later.

## SVG: a drawing made of elements
```live
<svg viewBox="0 0 200 110" width="260" role="img" aria-label="A sun above a hill">
  <rect width="200" height="110" rx="12" fill="#d9eef0"/>
  <circle class="sun" cx="150" cy="35" r="16" fill="#f2b705"/>
  <path d="M0 90 Q 60 40 120 85 T 200 80 V110 H0 Z" fill="#008080"/>
</svg>
%%
svg { max-width: 100%; height: auto; }
.sun { transition: fill 0.3s; }
svg:hover .sun { fill: #e76f51; }
```

It's HTML's cousin: shapes instead of paragraphs. So CSS can colour it, and it stays sharp at any size. `viewBox` is the drawing paper: 200 wide, 110 high. `width` is how big you hang it on the wall.

An icon with `fill="currentColor"` takes the colour of the text around it. That's how one icon works in every button.

## canvas: a sheet you paint on
```html
<canvas id="c" width="300" height="150">A chart of the marks</canvas>
<script>
  const pen = document.querySelector("#c").getContext("2d");
  pen.fillStyle = "#008080";
  [92, 74, 81].forEach((m, i) => pen.fillRect(20 + i * 60, 140 - m, 40, m));
</script>
```

@art compare
{"left":{"title":"SVG","sub":"Pieces you can touch","points":["Every shape is an element","CSS and clicks work on it","Sharp at every size","Slow with many thousand shapes"]},"right":{"title":"canvas","sub":"Wet paint","points":["Only dots, no elements","Fast: games, photo editing","Needs JavaScript","Screen readers see nothing"]}}
Icons and small charts: SVG. Games and thousands of dots: canvas.
@end

## data-: your own attributes
```html
<li class="student" data-id="42" data-batch="evening">Asha</li>
<script>
  const li = document.querySelector(".student");
  li.dataset.id;     // "42", always text
  li.dataset.batch;  // "evening"
</script>
```

Everything that starts with `data-` belongs to you. CSS can use it too: `[data-batch="evening"] { ... }`.

## Memory in the browser
| Where | How long | How much | For |
|---|---|---|---|
| `localStorage` | Until somebody deletes it | About 5 MB | Dark mode, last open tab |
| `sessionStorage` | Until the tab is closed | About 5 MB | A half-filled form |
| Cookie | As long as you say | 4 KB | Login. It travels with every request |
| IndexedDB | Until somebody deletes it | Much more | Apps that work offline |

```js
localStorage.setItem("theme", "dark");
localStorage.getItem("theme");            // "dark"
localStorage.setItem("user", JSON.stringify({ name: "Asha" }));
JSON.parse(localStorage.getItem("user")); // the object again
```

::: class
`localStorage` is a sticky note on your own fridge. It's still there tomorrow, but only on this fridge. Your phone doesn't know what's written there.
:::

::: mistake
Keeping a password or a login token in `localStorage`. Every script on the page can read it, also one that somebody smuggled in. A login belongs in a cookie with `HttpOnly`, which no script can see.
:::

## Asking the device
```js
navigator.geolocation.getCurrentPosition(
  (p) => console.log(p.coords.latitude, p.coords.longitude),
  () => console.log("Not allowed, or not found")
);
```

The browser asks the person first, and it only works on `https`. Ask when it makes sense, for example after a click on "Shops near me". Whoever asks at the first second gets a no. And always have a plan for the no.

## template: HTML in the drawer
```html
<template id="row"><li class="student"></li></template>
<ul id="list"></ul>
<script>
  for (const name of ["Asha", "Ravi"]) {
    const li = document.querySelector("#row").content.cloneNode(true);
    li.querySelector("li").textContent = name;
    document.querySelector("#list").append(li);
  }
</script>
```

What's inside `template` isn't shown and does nothing until you take out a copy. Note `textContent`: it treats a name as text. With `innerHTML`, somebody called `<img onerror=...>` could run code on your page.

### A "stupid" question: do I have to understand the JavaScript in here now?
No. Look only at what's *possible*. When you need it one day, you'll remember: "There was something for that." Then you come back.

## Check yourself
::: ask A logo: SVG or PNG?
SVG. Sharp on every screen, small, and CSS can change its colour.
:::
::: ask What does dataset.id give you for data-id="42"?
The text `"42"`. If you want to calculate, make a number of it with `Number()`.
:::
::: ask Why doesn't your phone know the dark mode you chose on the laptop?
`localStorage` lives in one browser on one device.
:::
::: ask Interview: localStorage, sessionStorage or cookie?
Cookies go to the server with each request, so they're for logins. `localStorage` stays in the browser until it's deleted, `sessionStorage` until the tab is closed.
:::
::: try Draw the flag of India as SVG, with three rect and a circle.
A `viewBox` of `0 0 90 60`, each stripe 20 high. If you want the wheel with 24 spokes: `line` and `transform="rotate(15 45 30)"`.
:::

::: remember
SVG for shapes, canvas for dots, `data-` for your own facts. Nothing secret in `localStorage`.
:::
