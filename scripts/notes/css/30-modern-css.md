# Modern CSS
part: Stage 5: Professional CSS
> Nesting, :has(), @layer, @supports and more: what used to need a tool or JavaScript.
---
## The old road and the new bridge
For years there was no bridge over the river, so everybody drove 20 km around it. Then the bridge was built. And ten years later, some people still drive around it, because "that's how you get there".

Many tricks from old tutorials are such roads around. This chapter shows you the bridges.

| Earlier | Today |
|---|---|
| Sass for nesting | Nesting in CSS |
| JavaScript for "the box with the ticked field" | `:has()` |
| `!important` | `@layer` |
| `padding-top: 56.25%` for videos | `aspect-ratio` |
| Ten breakpoints for a headline | `clamp()` |
| A library for menus | `popover`, `dialog` |

## Nesting
```live
<div class="card"><h4>Python</h4><p>Twelve weeks, in the evening.</p></div>
%%
.card {
  border: 1px solid #dfe7e8; border-radius: 14px; padding: 18px;

  & h4 { margin: 0 0 4px; }
  & p { margin: 0; color: #5b6b6b; }
  &:hover { border-color: #006d6d; }

  @media (min-width: 500px) { padding: 28px; }
}
```

`&` stands for "the one outside". `&:hover` is `.card:hover`, and `& h4` is `.card h4`. What belongs together stands together, media queries as well.

One difference from Sass: `&__title` doesn't work. Here `&` is an element, not a piece of text.

::: mistake
Nesting five levels deep, just because the HTML is. Then you've built the long selectors from chapter 2 again, only nicely indented. Two levels, no more.
:::

## @layer, in daily use
You know it from chapter 4. The most useful case: foreign CSS that shouldn't win against yours.

```css
@layer library, mine;
@import url("datepicker.css") layer(library);

@layer mine { .date { border-radius: 10px; } }   /* wins, whatever the library does */
```

## @supports: ask first
```live
<p class="t">Do you know subgrid?</p>
%%
.t::after { content: " No."; }
@supports (grid-template-rows: subgrid) { .t::after { content: " Yes."; } }
```

First the simple version for everybody. Then, in `@supports`, the nice one for those who can do it. This attitude has a name: **progressive enhancement**. Everybody gets chai, and some get a biscuit with it.

How do you find out what works where? Look for the **Baseline** sign on MDN. *Newly available* means: in all big browsers, but only for a short time. *Widely available*: for more than two and a half years, so take it without worrying. For details, caniuse.com.

## Colours that calculate
```live
<div class="a">Base</div><div class="b">Lighter</div><div class="c">Half see-through</div>
%%
div { --base: #006d6d; padding: 14px; color: white; border-radius: 10px; margin-bottom: 8px; }
.a { background: var(--base); }
.b { background: oklch(from var(--base) calc(l + 0.2) c h); color: #0c1a1a; }
.c { background: rgb(from var(--base) r g b / 0.5); color: #0c1a1a; }
```

"Take this colour, and make it a little lighter." One main colour is enough, and the browser works out the rest.

## Things that appear
Until recently, an element could fade *out* but not *in* when it came from `display: none`. Now there's a starting point:

```live h=170
<button popovertarget="p">Show the hint</button><div id="p" popover>I came in softly.</div>
%%
button { font: inherit; padding: 10px 16px; border-radius: 10px; border: 1px solid #b9c8cc; background: white; }
[popover] { inset: 80px auto auto 16px; margin: 0; border: 1px solid #dfe7e8; border-radius: 12px; padding: 14px 18px; opacity: 0; translate: 0 -8px; transition: opacity 0.2s, translate 0.2s, display 0.2s allow-discrete, overlay 0.2s allow-discrete; }
[popover]:popover-open { opacity: 1; translate: 0 0; }
@starting-style { [popover]:popover-open { opacity: 0; translate: 0 -8px; } }
```

`@starting-style` says where it comes from. `allow-discrete` lets `display` wait until the fading is done.

## A short list of small gifts
| Line | Gift |
|---|---|
| `accent-color: teal` | Checkboxes and sliders in your colour |
| `text-wrap: balance` | Beautiful headlines |
| `scroll-margin-top: 80px` | An anchor doesn't hide under the sticky header |
| `scroll-snap-type: x mandatory` | A row of cards that clicks into place |
| `field-sizing: content` | A text field that grows as you write |
| `view-transition-name` | Pages that change softly into each other |
| `inert` in the HTML | A part that's switched off for mouse and keyboard |

Some of these are young. Look at Baseline first, and ask: is it bad if it's missing? If it only becomes a little less pretty, take it.

::: class
You needn't go to every new shop on the day it opens. But once a year you should walk down the street and see what's new. Set yourself a date: every January, one evening, "What's new in CSS".
:::

### A "stupid" question: must I learn all of this by heart?
No. It's enough to know that there's a bridge. When you're standing at the river, you'll look it up.

## Check yourself
::: ask What is & in nested CSS?
The outer selector. `&.active` inside `.tab` is `.tab.active`.
:::
::: ask What does progressive enhancement mean?
First a version that works everywhere, then extras for browsers that can do more.
:::
::: ask An anchor link lands under your sticky header. What helps?
`scroll-margin-top` on the target.
:::
::: ask Interview: how do you decide whether to use a new CSS feature?
I look at Baseline and at who my visitors are. If it only makes things nicer, I can use it at once. If the page depends on it, I need a simple version beside it, with `@supports`.
:::
::: try Find an old stylesheet of yours with Sass nesting or JavaScript for a menu, and rebuild it with what the browser can do today.
Count the lines before and after.
:::

::: remember
Know that the bridge is there. Nest two levels at most. The simple version for all, the biscuit for some.
:::
