# CSS Performance
part: Stage 5: Professional CSS
> Why some pages feel heavy: layout, paint, jumping content, and how you measure instead of guessing.
---
## Moving one chair, or the whole room
You want to repaint a chair: ten minutes. You want to move the chair to the other side: also quick. But if you make the *table* longer, all the chairs have to move, then the cupboard, then the door doesn't open any more.

The browser knows exactly these three kinds of work:

@art flow
{"items":[["Layout","How large is everything, and where? The table gets longer. Expensive"],["Paint","Fill in colours, letters, shadows. Paint the chair. Medium"],["Composite","Put finished layers on top of each other. Move the picture. Cheap"]]}
If one of them has to be done again, everything below it does too.
@end

| You change | What has to be done again |
|---|---|
| `width`, `height`, `margin`, `font-size`, `top` | Layout, paint, composite |
| `color`, `background`, `box-shadow` | Paint, composite |
| `transform`, `opacity` | Usually only composite |

"Layout again" is also called a **reflow**, "paint again" a **repaint**.

## 16 milliseconds
For movement to look smooth, the browser needs 60 pictures a second. That's **16 ms** for each, and it has its own things to do in that time. On your M2 everything is fast. On a phone for ₹8,000, the same work takes several times as long. There you see whether you animated `left` or `translate`.

```live
<p>left, layout every time</p><div><i class="a"></i></div><p>translate, only moved</p><div><i class="b"></i></div>
%%
p { margin: 0 0 4px; font-size: 0.9rem; } div { position: relative; height: 34px; background: #eef5f5; border-radius: 99px; margin-bottom: 12px; overflow: hidden; }
i { position: absolute; top: 5px; left: 5px; width: 24px; height: 24px; border-radius: 50%; background: #006d6d; }
.a { animation: l 1.6s ease-in-out infinite alternate; } .b { animation: t 1.6s ease-in-out infinite alternate; background: #a14a08; }
@keyframes l { to { left: 160px; } } @keyframes t { to { translate: 155px 0; } }
@media (prefers-reduced-motion: reduce) { i { animation: none; } }
```

They look the same here. Open F12, *Performance*, slow the processor down 6 times, record, and compare. **Don't believe me. Measure.**

## The three numbers Google looks at
| Name | The question of the visitor | Good | What CSS has to do with it |
|---|---|---|---|
| **LCP** | When do I see the main thing? | under 2.5 s | CSS and fonts that hold up the first picture |
| **CLS** | Does it jump away under my finger? | under 0.1 | Pictures without a size, late fonts |
| **INP** | Does it answer when I press? | under 200 ms | Mostly JavaScript, sometimes huge layouts |

## Making it stop jumping
```css
img, video { width: 100%; height: auto; }        /* with width and height in the HTML */
.ad { min-height: 250px; }                        /* keep the seat free */
@font-face { font-family: "Inter Fallback"; src: local("Arial"); size-adjust: 107%; }
```

The last line makes Arial as wide as Inter. When the real font arrives, no line breaks somewhere else. Many frameworks, Next.js too, do that for you.

## Less work for the browser
```css
.long-list > li { content-visibility: auto; contain-intrinsic-size: auto 120px; }
```

"Don't draw what nobody can see yet. Assume 120 pixels." On a page with 500 comments you feel the difference at once.

What else helps, in the order of its effect:

1. **Smaller pictures.** Nearly always number one. No CSS can make up for a 4 MB photo.
2. **Fewer fonts.** One variable font instead of six files.
3. **CSS you don't use.** F12, *Coverage* shows the red part.
4. **Big soft shadows and `filter: blur()`** on large areas, especially in motion.

What hardly helps: worrying whether `.a .b` is slower than `.b`. People discussed that in 2010. Today it's thousandths of a millisecond.

::: mistake
`will-change: transform` on everything, "to be safe". Each such element becomes a layer of its own and costs memory. A phone gets slower from it. Use it only for something that really stutters, and take it away afterwards.
:::

::: class
A doctor who gives medicine without examining you is dangerous. It's the same with performance: first measure, then *one* change, then measure again. If the number doesn't move, take the change out.
:::

### A "stupid" question: does my small page need all this?
Two things of it, yes: small pictures, and width and height on them. That's 90 percent of the way, and it takes ten minutes.

## Check yourself
::: ask Why is translate cheaper than left?
`left` makes the browser calculate the layout again. `translate` only moves the finished picture.
:::
::: ask What is CLS, and how do you avoid it?
How much things jump while loading. Give pictures a size, keep places free, load fonts carefully.
:::
::: ask Your page is slow. What do you do first?
Measure: Lighthouse or *Performance* in F12, with a slowed-down processor and network.
:::
::: ask Interview: what is the difference between reflow and repaint?
In a reflow, sizes and positions are calculated again, and that often affects many elements. A repaint only draws again. A reflow always brings a repaint with it, not the other way round.
:::
::: try Open your page in Lighthouse for mobile. Write down the three numbers. Change one thing. Measure again.
Do it three times. You'll be surprised which of the three changes counted.
:::

::: remember
Move, don't push. Keep seats free. And measure before you repair.
:::
