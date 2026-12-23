# Responsive Web Design
part: Stage 3: Responsive design
> One page for the ₹8,000 phone and the big monitor: mobile first, breakpoints and sizes that flow.
---
## Water takes the shape of the glass
Pour water into a glass, a bottle, a bucket. It's always the same water. A printed poster is ice: put it into a smaller frame, and it breaks.

Your students open your page on a phone in the bus. Your uncle opens it on a TV. You don't know the glass. So build water.

| Word | Meaning |
|---|---|
| **Fixed** | 1200 pixels, whatever happens. Ice |
| **Fluid** | Everything in percent and shares |
| **Adaptive** | A few finished sizes, and it jumps between them |
| **Responsive** | Fluid, *and* it rearranges itself when that makes sense |

First of all, this line has to be in the HTML. Without it nothing here works on a phone:

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
```

## Mobile first is a way of thinking
Don't ask: how do I squeeze my big page onto a phone? Ask: **what does the person need if there's only room for one thing?** That comes first. On larger screens you have room for more.

```live sizes
<main><section class="top"><h1>Learn Python in the evening</h1><p>Small batches in Indore.</p><a>Book a free class</a></section><aside><b>Next start</b><br>11 January, 6 pm</aside></main>
%%
main { display: grid; gap: 16px; }
h1 { margin: 0; line-height: 1.15; }
a { display: block; background: #006666; color: white; text-align: center; padding: 14px; border-radius: 10px; }
aside { background: #e3f1f1; border-radius: 12px; padding: 16px; }
@media (min-width: 700px) {
  main { grid-template-columns: 2fr 1fr; align-items: center; padding: 24px; }
  a { display: inline-block; padding-inline: 28px; }
}
```

The normal CSS is for the phone. `@media (min-width: 700px)` adds something from 700 pixels on. Nothing has to be undone, so there's less code.

::: class
Pack a rucksack for a trek: water, jacket, torch. That's the phone. If you go by car, you *add* the folding chair. Nobody packs the car first and then tries to press the chair into the rucksack.
:::

## Where does a breakpoint go?
Not at "iPhone" and not at "iPad". There are thousands of devices. Pull your window slowly wider, and watch. At the moment it starts to look silly, lines too long, a big empty hole, *there* is your breakpoint.

In practice, two or three are enough for a page. Often you'll need none, because `auto-fill` and `flex-wrap` already do the job.

Newer way of writing: `@media (width >= 700px)`. Same meaning, easier to read.

## Sizes that flow
A headline: 32px on the phone, 56px on the monitor. And in between? With breakpoints it jumps. With `clamp()` it grows:

```live sizes
<h1>Time is value</h1>
<p>Room and letters grow with the screen.</p>
%%
body { padding: clamp(8px, 4vw, 48px); }
h1 { font-size: clamp(2rem, 1.2rem + 3.5vw, 3.75rem); margin: 0; line-height: 1.1; }
```

@art lines
{"title":"clamp(2rem, 1.2rem + 3.5vw, 3.75rem)","rows":[["2rem","Never smaller than this"],["1.2rem + 3.5vw","What I'd like: a bit fixed, a bit from the window"],["3.75rem","Never larger than this"]]}
Smallest, wish, largest. The brakes are built in.
@end

Never write only `vw` in font sizes. Somebody who zooms in would see no larger letters. The part with `rem` keeps zooming alive.

`min(100%, 640px)` is "640, but never wider than the parent". `max(16px, 4vw)` is "4vw, but at least 16". With `min()` you get the *smaller*, so it works as an upper limit. Everybody mixes that up in the beginning.

## The container for every page
```live sizes
<div class="wrap"><p>This text never gets too long to read, and it never sticks to the edge of the phone.</p></div>
%%
body { margin: 0; background: #eef5f5; }
.wrap { width: min(100% - 32px, 640px); margin-inline: auto; background: white; padding-block: 24px; }
p { margin: 0; }
```

One line instead of three. You'll carry it into every project.

## Asking other things
| Question | True when |
|---|---|
| `(hover: hover)` | There's a real mouse |
| `(pointer: coarse)` | It's a finger |
| `(orientation: landscape)` | It's lying on its side |
| `(prefers-color-scheme: dark)` | The person likes dark |
| `(prefers-reduced-motion: reduce)` | Movement makes this person dizzy |

`@media (hover: hover) { .card:hover {...} }` saves phones from hover styles that stick after a tap.

## Sharp screens
A phone says it's 400 pixels wide, but it really has 1200 dots. This factor, here 3, is the **device pixel ratio**. So a picture shown 400 wide needs up to 1200 dots to be sharp. With `srcset` the browser takes the right file, see [Images](/notes/html/images). For logos take SVG, and forget the question.

::: mistake
Testing only by making the browser window narrow. A thumb is thicker than a mouse, the keyboard covers half the screen, and mobile data is slow. Hold a real phone in your hand before you say "done". One hand, on the stairs.
:::

### A "stupid" question: which screen size should I design for?
For 360 pixels, and for everything above it. If it works at 360 and flows upwards, it works on phones that haven't been invented.

## Check yourself
::: ask What does mobile first mean in the code?
The normal rules are for small screens. `min-width` adds things for larger ones.
:::
::: ask clamp(1rem, 2vw, 2rem) in a window of 2000 pixels. How large?
2vw would be 40px. The limit is 2rem, so 32px.
:::
::: ask min(100%, 600px) on a phone 360 wide. What do you get?
360 pixels. `min` takes the smaller one.
:::
::: ask Interview: responsive or adaptive?
Adaptive has a few fixed layouts and jumps between them. Responsive flows between breakpoints and only rearranges at some points.
:::
::: try Open your favourite website and pull the window slowly from wide to narrow.
Write down every moment when something rearranges. Those are its breakpoints. What did they keep on the phone, and what did they drop?
:::

::: remember
Phone first, then add. Breakpoints where it looks silly, not where a device is. `clamp` with `rem` in it.
:::
