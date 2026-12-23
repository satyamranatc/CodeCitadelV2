# Effects and Motion
part: Stage 4: Design taste
> Movement that explains, not movement that shows off: transitions, transforms, keyframes and scroll.
---
## The lift that doesn't jerk
A good lift starts softly, gets faster, and stops softly. You hardly notice it. A bad one jerks, and your stomach knows. Nothing in the real world begins or ends at full speed.

On a screen, things often simply *appear*: there's nothing, bang, there's a menu. The eye asks: where did that come from? Motion is the answer to exactly this question. And if nobody asked anything, you don't need motion.

| Good reason | Example |
|---|---|
| Where does it come from? | The menu grows out of its button |
| Did it work? | The button gives way under your finger |
| What has changed? | The deleted row folds up |
| Where should I look? | One thing moves, everything else is still |

"Because it looks cool" isn't on the list.

## transition: from here to there
```live
<button class="a">Without</button> <button class="b">With</button>
%%
button { font: inherit; font-weight: 600; padding: 14px 22px; border: 0; border-radius: 12px; background: #006d6d; color: white; cursor: pointer; margin-right: 8px; }
button:hover { background: #17a2a2; translate: 0 -3px; }
.b { transition: background-color 0.18s ease-out, translate 0.18s ease-out; }
.b:active { translate: 0 0; scale: 0.98; }
```

Two states and a way between them. The `transition` belongs on the *normal* state, not in `:hover`. Otherwise it goes there softly and jumps back.

## Four things you may move
```live
<i class="t">translate</i><i class="s">scale</i><i class="r">rotate</i><i class="o">opacity</i>
%%
body { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 14px; }
i { font-style: normal; background: #e3f1f1; padding: 22px 0; text-align: center; border-radius: 12px; transition: 0.25s ease-out; cursor: pointer; }
.t:hover { translate: 0 -8px; } .s:hover { scale: 1.08; } .r:hover { rotate: 4deg; } .o:hover { opacity: 0.4; }
```

`translate`, `scale`, `rotate` and `opacity` are cheap. The graphics chip moves a finished picture. If you animate `width`, `height`, `top` or `margin`, the browser has to work out the whole page again sixty times a second. On a cheap phone you see every one of them.

In older code you'll find `transform: translateY(-8px) scale(1.1)`. The same thing in one line.

## Timing is taste
| What | How long |
|---|---|
| Button, colour, small things | 100 to 200 ms |
| Menu, card, window | 200 to 300 ms |
| Large areas | 300 to 500 ms |

Everything over half a second is a waiter who bows before he brings the water. Beautiful the first time. You see it forty times a day.

| Curve | Feels like | For |
|---|---|---|
| `ease-out` | Arrives and settles | Whatever comes in. Nearly always this |
| `ease-in` | Speeds up and is gone | Whatever leaves |
| `ease-in-out` | The lift | From one place to another |
| `linear` | A machine | Only things that turn for ever |

```live
<div class="track"><i class="lin"></i></div><div class="track"><i class="out"></i></div><div class="track"><i class="spring"></i></div>
%%
.track { background: #e3f1f1; border-radius: 99px; padding: 6px; margin-bottom: 10px; }
i { display: block; width: 28px; height: 28px; border-radius: 50%; background: #006d6d; animation: go 2.4s infinite alternate; }
.lin { animation-timing-function: linear; }
.out { animation-timing-function: cubic-bezier(0.2, 0.9, 0.2, 1); }
.spring { animation-timing-function: cubic-bezier(0.5, 1.6, 0.4, 1); }
@keyframes go { from { margin-left: 0; } to { margin-left: calc(100% - 44px); } }
@media (prefers-reduced-motion: reduce) { i { animation: none; } }
```

Look at the second one, then at the first. `linear` suddenly looks dead, doesn't it?

And things leave faster than they come. 250 in, 150 out. Whoever closes a menu has already decided.

## keyframes: a small film
```live
<p class="dot"><span></span>Live now</p>
%%
.dot { display: flex; align-items: center; gap: 12px; font-weight: 600; margin: 8px; }
.dot span { width: 12px; height: 12px; border-radius: 50%; background: #c62828; animation: pulse 1.8s ease-out infinite; }
@keyframes pulse { from { box-shadow: 0 0 0 0 rgb(198 40 40 / 0.5); } to { box-shadow: 0 0 0 14px rgb(198 40 40 / 0); } }
@media (prefers-reduced-motion: reduce) { .dot span { animation: none; } }
```

`transition` goes from A to B when something changes. `@keyframes` plays by itself, with as many stations as you like: `0%`, `30%`, `100%`.

When several things come in, let them come *shortly* one after the other: 40 ms apart, at most five of them. If the twelfth card is still flying while you want to read, it's a circus.

## Driven by scrolling
```live h=200
<div class="bar"></div><h4>Scroll here</h4><p>The line at the top follows your reading. No JavaScript is needed for that.</p><p>It's a good example of motion with a meaning: how much is left?</p><p>A bad example would be every paragraph flying in from the side.</p><p>People came to read.</p><p>The end.</p>
%%
.bar { position: fixed; inset: 0 0 auto; height: 5px; background: #006d6d; transform-origin: left; animation: grow linear; animation-timeline: scroll(); }
@keyframes grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
p { margin: 0 0 28px; }
```

`animation-timeline: scroll()` replaces the clock with the scrollbar. `view()` runs while an element crosses the window. Not every browser knows it yet, so it has to be an extra and never the only way to see something.

## Glass, clay and other fashions
```live
<div class="scene"><div class="glass">Glass</div><div class="neu">Neumorphism</div></div>
%%
.scene { background: url(/design/photo-1.svg) center / cover; border-radius: 16px; padding: 28px 20px; display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.scene > div { padding: 26px 0; text-align: center; border-radius: 16px; font-weight: 600; }
.glass { background: rgb(255 255 255 / 0.55); backdrop-filter: blur(14px) saturate(1.4); border: 1px solid rgb(255 255 255 / 0.6); }
.neu { background: #e4ebec; box-shadow: 6px 6px 14px #b6c0c2, -6px -6px 14px #ffffff; }
```

- **Glassmorphism** makes sense when something really lies *above* something else: a bar over a map. On a white page it's glass in front of nothing.
- **Neumorphism** looks as if it's pressed out of clay. Pretty in a picture, but you can't see what's a button. Know it, and leave it.
- **Gradients and glowing blobs** in the background: ask what they say. If the answer is "nothing", you know what to do.

Every fashion has a date. Good spacing hasn't.

## The person who gets sick from it
For some people, large movements bring real dizziness and nausea. They've switched on a setting in their phone. Listen to it:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

Better still: exchange large movement for a soft fade. The answer to "where does it come from?" can also be given quietly.

::: mistake
`transition: all 0.5s`. Then everything moves, also things you never thought of, such as the focus ring that comes crawling in half a second late. Name what should move.
:::

### A "stupid" question: how do I find out whether my animation is too much?
Use your own page for ten minutes, as if you had to work with it. What annoys you by then annoys everyone. What you no longer notice is right.

## Check yourself
::: ask Which properties can be animated cheaply?
`transform`, so `translate`, `scale` and `rotate`, and `opacity`.
:::
::: ask Which curve for a menu that appears?
`ease-out`, about 200 ms.
:::
::: ask Why does the transition go on the normal state?
Then it works in both directions. In `:hover` only on the way there.
:::
::: ask Interview: transition or animation?
A transition reacts to a change between two states. An animation with keyframes runs by itself, can have many steps, and can repeat.
:::
::: try Build a like button: it's pressed, the heart fills, makes a tiny jump, done. All in 300 ms.
Ask with every step: which question of the eye does this answer?
:::

::: remember
Motion answers "where from?" Under 300 ms, `ease-out`, only transform and opacity. And respect those who don't want it.
:::
