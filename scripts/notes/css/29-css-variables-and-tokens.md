# Variables and Design Tokens
part: Stage 5: Professional CSS
> One place for each decision: colours, sizes and themes that change the whole page with one line.
---
## The phone number on forty posters
Your institute gets a new phone number. It's printed on forty posters, in six leaflets and on the board outside. Good luck.

If every poster had said "number: ask at the desk", you'd change *one* note at the desk. That's a variable: not the value everywhere, but the place where it stands.

```live
<button>Join</button> <a href="#x">See the plan</a>
%%
:root { --primary: #006d6d; --round: 12px; }
button { font: inherit; font-weight: 600; background: var(--primary); color: white; border: 0; padding: 12px 20px; border-radius: var(--round); margin-right: 12px; }
a { color: var(--primary); }
```

Two hyphens to define it, `var()` to use it. `:root` is the highest element of the page, so everyone inherits it.

## They're inherited, and that's the magic
```live
<div class="card"><b>Python</b></div><div class="card sun"><b>Web</b></div>
%%
.card { --c: #006d6d; border: 1px solid var(--c); color: var(--c); background: color-mix(in srgb, var(--c) 8%, white); padding: 16px; border-radius: 12px; margin-bottom: 10px; }
.sun { --c: #a14a08; }
```

The second card changes *one* value, and line, letters and ground follow. A variable is like a family name: whoever is born below gets it, until somebody chooses another one.

`color-mix()` mixes two colours. 8 percent of the main colour with white gives the pale ground by itself.

A spare value for the case that nobody defined it: `var(--gap, 16px)`.

::: mistake
A typing mistake in the name: `var(--primry)`. No warning. The property simply becomes *unset*, so a background is see-through. When a colour disappears without a reason, check the spelling first.
:::

## Tokens: from value to meaning
A big team doesn't have one floor of names but two:

@art flow
{"items":[["Raw values","`--teal-700: #006d6d`"],["Meaning","`--color-action: var(--teal-700)`"],["Component","`button { background: var(--color-action) }`"]]}
The button doesn't know that it's teal. It only knows that it's an action.
@end

```css
:root {
  /* 1. What there is */
  --teal-700: #006d6d;  --teal-300: #5cc2c2;
  --grey-0: #ffffff;    --grey-900: #111a1a;   --grey-100: #e4eded;  --grey-800: #172323;

  /* 2. What it's for */
  --color-bg: var(--grey-0);
  --color-text: var(--grey-800);
  --color-action: var(--teal-700);

  --space-1: 4px; --space-2: 8px; --space-4: 16px; --space-6: 24px;
  --radius-s: 8px; --radius-m: 14px;
  --text-s: 0.875rem; --text-m: 1rem; --text-l: 1.5rem;
}
```

These are called **design tokens**: the decisions of the design, with a name. The same list is in Figma, on the website and in the Android app.

## A theme is only a second list
```live
<label><input type="checkbox"> Dark</label>
<article><h4>Evening batch</h4><p>Starts on 11 January</p><b>Join</b></article>
%%
:root { --bg: #ffffff; --card: #f3f8f8; --text: #172323; --soft: #566a6a; --go: #006d6d; --on-go: white; }
:root:has(input:checked) { --bg: #111a1a; --card: #1c2929; --text: #e4eded; --soft: #a3b5b5; --go: #5cc2c2; --on-go: #0c1a1a; }
body { background: var(--bg); color: var(--text); transition: background-color 0.2s; }
article { background: var(--card); border-radius: 16px; padding: 20px; margin-top: 12px; }
h4, p { margin: 0 0 4px; } p { color: var(--soft); }
b { display: inline-block; margin-top: 12px; background: var(--go); color: var(--on-go); padding: 10px 18px; border-radius: 10px; }
```

Tick the box. Not a single component knows about dark mode. Usually you write `[data-theme="dark"]` on `html`, and a few lines of JavaScript set it and remember it.

## With JavaScript and with a type
```js
const root = document.documentElement;
root.style.setProperty("--primary", "#7c2d12");
getComputedStyle(root).getPropertyValue("--primary"); // "#7c2d12"
```

For CSS, a variable is only text. So it can't make a smooth transition between two values. If you tell it the type, it can:

```live
<div class="box">Move the mouse over me</div>
%%
@property --turn { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
.box { background: linear-gradient(var(--turn), #006d6d, #0b3d3d); color: white; padding: 32px; border-radius: 14px; text-align: center; transition: --turn 0.6s ease-out; }
.box:hover { --turn: 180deg; }
```

What doesn't work: variables in a media query. `@media (min-width: var(--m))` is ignored.

### A "stupid" question: should everything be a variable?
No. What occurs once is simply a value. A variable is a *decision* that has to be the same in several places. Forty tokens are good. Four hundred are a second language nobody speaks.

## Check yourself
::: ask What does var(--gap, 16px) do?
It takes `--gap`, or 16px if nobody has defined it.
:::
::: ask Why --color-action and not simply --teal?
The meaning stays when the colour changes. In dark mode the action isn't dark teal any more.
:::
::: ask A background has suddenly become see-through. What do you suspect?
A misspelt variable name. The value is then invalid, and the property goes back to its default.
:::
::: ask Interview: what are design tokens?
Named decisions of a design: colours, spacing, type, radii. They're the one source for design and code, usually on two levels, raw values and meanings, so that themes only change the second.
:::
::: try Take a finished page, and collect all its colours in :root. Then make a dark theme without touching a component.
Whenever you *do* have to touch one, write down why. Usually a name was missing.
:::

::: remember
A decision has one place. First what there is, then what it's for. And a theme is only a second list.
:::
