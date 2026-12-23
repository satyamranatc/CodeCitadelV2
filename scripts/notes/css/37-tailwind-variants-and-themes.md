# Tailwind: States, Screens, Themes
part: Stage 6: Tailwind CSS
> Prefixes for hover, phones and dark mode, your own tokens with @theme, and patterns that you reuse.
---
## A small word in front
"Bring an umbrella." - "*If it rains*, bring an umbrella." One condition in front, the rest of the sentence stays the same. That's exactly how Tailwind does everything that needs a separate rule in CSS:

@art tokens
{"unit":"part","lines":[{"name":"md:hover:bg-teal-800","items":[["md:","from 768 pixels on"],["hover:","when the mouse is there"],["bg-teal-800","this background"]]}]}
Read from left to right, like a sentence with conditions.
@end

## States
```live tw
<button class="rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white transition hover:bg-teal-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-400 active:scale-98 disabled:opacity-50">Book a class</button>
<a href="#c" class="group mt-4 block rounded-xl border border-gray-200 p-4 hover:border-teal-600"><b class="group-hover:text-teal-700">CSS from zero</b><p class="text-gray-500">The heading knows that the card is touched.</p></a>
```

| Prefix | When |
|---|---|
| `hover:` `focus-visible:` `active:` `disabled:` | You know them |
| `group-hover:` | When the *ancestor* with `group` is touched |
| `peer-checked:` | When the *brother before it* with `peer` is ticked |
| `has-checked:` | When something inside is ticked. `:has()` |
| `first:` `last:` `odd:` | By place |
| `before:` `after:` `placeholder:` | Pseudo-elements |
| `aria-expanded:` `data-[state=open]:` | By attribute |
| `motion-reduce:` | For those who don't want movement |

## Screens
```live tw sizes
<div class="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
  <div class="rounded-xl bg-teal-50 p-6">Python</div>
  <div class="rounded-xl bg-teal-50 p-6">Web</div>
  <div class="rounded-xl bg-teal-50 p-6 sm:max-lg:col-span-2">SQL</div>
</div>
```

| Prefix | From |
|---|---|
| none | **every** width, the phone included |
| `sm:` | 640 px |
| `md:` | 768 px |
| `lg:` | 1024 px |
| `xl:` | 1280 px |

It's mobile first, like chapter 15.

::: mistake
Thinking `sm:` means "on small screens". It means "from 640 *upwards*". What should be true on phones gets **no** prefix. In every batch, half of the class falls into this once.
:::

Container queries: put `@container` on the parent, then `@md:flex-row` on the child. Note that these steps are different and smaller than those of the screen: `@md` is 28rem.

## Dark
```live tw
<div class="grid gap-3 sm:grid-cols-2">
  <div class="rounded-2xl bg-white p-5 text-gray-900 ring-1 ring-gray-200"><b>Light</b><p class="text-gray-500">bg-white</p></div>
  <div class="rounded-2xl bg-gray-900 p-5 text-gray-100"><b>Dark</b><p class="text-gray-400">dark:bg-gray-900</p></div>
</div>
```

You write both on the same element: `bg-white dark:bg-gray-900`. By default it follows the setting of the device. If people should choose for themselves, one line in the CSS:

```css
@custom-variant dark (&:where(.dark, .dark *));
```

Then a class `dark` on `html` decides.

## Your own theme
Since version 4 it's written in CSS. Everything in `@theme` becomes a variable *and* a family of classes:

```live tw
<article class="max-w-xs rounded-card border border-line bg-surface p-6">
  <h3 class="text-xl font-bold text-ink">Fees are due on Monday</h3>
  <p class="mt-1 text-muted">Pay by UPI or at the desk.</p>
  <button class="mt-5 rounded-lg bg-action px-5 py-2.5 font-semibold text-white">Pay ₹1,500</button>
</article>
%%
@import "tailwindcss";

@theme {
  --color-action: #006d6d;
  --color-ink: #172323;
  --color-muted: #5b6b6b;
  --color-surface: #f5f8f8;
  --color-line: #e1e9e9;
  --radius-card: 18px;
}
```

From `--color-action` you get `bg-action`, `text-action`, `border-action`, `ring-action`. From `--radius-card`, `rounded-card`.

Now look at the HTML: no `teal-700` any more. It says `action`, `ink`, `muted`. Those are the tokens from chapter 29. That's the point where a box of spices becomes *your* kitchen.

With names like these you can also do without most `dark:` words. Change the variables in the dark, and everything follows.

## When the same row comes for the fifth time
First thought: `@apply`, and make a class of it.

```css
.btn { @apply rounded-xl bg-action px-5 py-3 font-semibold text-white; }
```

It works, but then you're inventing names again. Better: make a **component**. In React, that's the natural way:

```jsx
const KINDS = {
  solid: "bg-action text-white hover:bg-action/90",
  quiet: "text-action hover:bg-action/10",
  danger: "text-red-700 hover:bg-red-50",
};

export function Button({ kind = "solid", className = "", ...rest }) {
  return <button className={`min-h-11 rounded-xl px-5 font-semibold transition ${KINDS[kind]} ${className}`} {...rest} />;
}
```

The long row stands in one place, once. Everywhere else you read `<Button kind="quiet">Cancel</Button>`. Complete words in the list, no pieces. You know why.

::: class
Nobody tells the cook at every table how to make dal. You write down "dal" and point at the recipe. Components are the names on the menu.
:::

### A "stupid" question: my lines get so long. Is that normal?
Yes. If a line gets *too* long, ask whether the element is doing too much, or whether a component is hiding in it. The length isn't the mistake, it only shows you one.

## Check yourself
::: ask What does sm:hidden do on a phone?
Nothing. It hides from 640 pixels upwards. To hide on phones: `max-sm:hidden` or `hidden sm:block`.
:::
::: ask How does a heading react when the whole card is touched?
Card `group`, heading `group-hover:...`.
:::
::: ask Where do you put your own colours in Tailwind 4?
Into `@theme` in the CSS, as `--color-name`.
:::
::: ask Interview: how do you avoid repeating long class lists?
With components, not with `@apply`. Variants are complete class names in an object. Colours and sizes come from `@theme`.
:::
::: try Rebuild the card from "Colour Theory" with eight tokens in @theme. Then change only the tokens for a bakery.
If you have to touch the HTML, there's still a `teal-700` hiding somewhere.
:::

::: remember
No prefix means phone too. `group` for ancestors, `peer` for brothers. Tokens in `@theme`, repetition in components.
:::
