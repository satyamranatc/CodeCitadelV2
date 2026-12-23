# Units
part: Stage 1: Foundations
> px, rem, em, %, vw, dvh, ch and fr: which one for what, and why.
---
"How far is it to the station?" - "Ten minutes." On foot or by scooter? A number means nothing until you know what it's measured against. `50%` is such an answer too. Half of *what*? If you ask this question every time, you've understood this chapter.

## Fixed or relative to something
```live
<div class="px">20px</div>
<div class="rem">1.25rem</div>
<div class="pc">60%</div>
<div class="ch">24ch: about 24 zeros wide</div>
%%
div { background: #e3f1f1; padding: 8px; margin-bottom: 8px; }
.px { font-size: 20px; }
.rem { font-size: 1.25rem; }
.pc { width: 60%; }
.ch { width: 24ch; }
```

The first two look the same. But if somebody sets larger letters in the browser, only the second one grows. That's the whole reason for `rem`.

::: class
`px` is "give me 200 grams". `rem` is "give me one plate". If the guest has a bigger plate, he gets more, and that's exactly what he wanted.
:::

## The table for every day
| Unit | Relative to | Take it for |
|---|---|---|
| `px` | Nothing | Lines, borders, shadows |
| `rem` | Font size of the page, usually 16px | Font sizes, spacing |
| `em` | Font size of this element | Room that grows with the text, in a button |
| `%` | The parent | Widths |
| `ch` | Width of a 0 | Length of lines: `max-width: 65ch` |
| `vw`, `vh` | 1 percent of the window | Large areas |
| `dvh`, `svh`, `lvh` | The same, honest on phones | Full-height screens |
| `fr` | A share of what's left | Only in grid |

1rem = 16px, 1.5rem = 24px, 0.875rem = 14px. After a week you stop calculating.

## rem or em?
`em` multiplies when elements are inside each other. `rem` never does:

```live
<ul class="em"><li>em one<ul><li>em two<ul><li>em three</li></ul></li></ul></li></ul>
<ul class="rem"><li>rem one<ul><li>rem two<ul><li>rem three</li></ul></li></ul></li></ul>
%%
.em li { font-size: 1.2em; }
.rem li { font-size: 1.2rem; }
```

So: font sizes in `rem`. `em` where something should follow the letters beside it:

```live
<button class="s">Small</button> <button class="l">Large</button>
%%
button { padding: 0.6em 1.2em; border-radius: 0.5em; border: 0; background: #006666; color: white; }
.s { font-size: 0.875rem; }
.l { font-size: 1.375rem; }
```

One padding, two buttons, and both look right.

## What is a percentage a percentage of?
- `width: 50%`: of the width of the parent.
- `height: 50%`: of the height of the parent. If the parent has no fixed height, it does **nothing**.
- `padding: 10%`: of the *width*, also at the top and bottom.
- `translate: 50%`: of the element itself.

::: mistake
`height: 100%` and nothing happens. The parent has no height of its own, so 100 percent of "I don't know" is "I don't know". Take `min-height: 100dvh`, or let flexbox and grid do the stretching.
:::

## The phone and its address bar
`100vh` on a phone is the height *without* the address bar, although the bar is there. So your button at the bottom lies underneath it. That's why there are three more:

| Unit | Height |
|---|---|
| `svh` | *Small*: address bar visible |
| `lvh` | *Large*: address bar gone |
| `dvh` | *Dynamic*: what's true at this moment |

For a full first screen take `min-height: 100svh`: it always fits and doesn't jump. For an app that fills the screen, `100dvh`. And always *min*-height, so that long text can grow.

## Calculating with units
```live
<div class="bar"><span>Menu, 100px</span><main>All the rest</main></div>
%%
.bar { display: flex; }
span { width: 100px; background: #006666; color: white; padding: 8px; box-sizing: border-box; }
main { width: calc(100% - 100px); background: #e3f1f1; padding: 8px; box-sizing: border-box; }
```

`calc()` may mix units. Plus and minus need a space on both sides. `min(100%, 640px)` takes the smaller one, `max()` the larger one, and `clamp()` comes in chapter 15.

### A "stupid" question: do I now have to convert everything into rem?
No. Font sizes yes, and the large distances if you like. A line of `1px` stays `1px`. Nobody needs a border that grows with the letters.

## Check yourself
::: ask Why rem for font sizes?
It follows the font size the person has chosen in the browser. `px` ignores it.
:::
::: ask How many pixels are 1.5rem?
24, if the page has the usual 16.
:::
::: ask Why does height: 100% often do nothing?
The parent has no fixed height. There's nothing to take 100 percent of.
:::
::: ask Interview: vh or dvh?
`vh` on phones means the large window without the address bar, so things are cut off. `dvh` follows the visible height, `svh` is the smallest one and doesn't jump.
:::
::: try In your browser settings, set the font size to 24, and open your own page.
Everything in `rem` has grown. What stayed small is in `px`. Now you know what to change.
:::

::: remember
Text in `rem`, lines in `px`, widths in `%`, line length in `ch`. And `min-height`, not `height`.
:::
