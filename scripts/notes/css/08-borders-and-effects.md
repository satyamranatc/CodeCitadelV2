# Borders, Corners and Shadows
part: Stage 1: Foundations
> Frames, round corners, outlines and shadows that look like light and not like dirt.
---
Lay a sheet of white paper on a white table. You can hardly see where it ends. Now lift one corner a little, and suddenly it's *there*. You haven't painted anything. A thin line of shadow was enough. That's how little it takes to separate things, and most pages use ten times as much.

## Borders
```live
<div class="a">1px solid</div>
<div class="b">dashed, for a drop zone</div>
<div class="c">only on the left</div>
%%
div { padding: 14px; margin-bottom: 10px; }
.a { border: 1px solid #d5dde0; }
.b { border: 2px dashed #7fb5b5; }
.c { border-left: 4px solid #008080; background: #f3f8f8; }
```

Width, style, colour. Without a style there's no border at all: `border: 2px teal` shows nothing.

Most beginners' borders are too dark. A border separates, it doesn't want to be seen. `#d5dde0` on white is nearly always enough.

## Round corners
```live
<div class="card"><div class="in">Inside</div></div>
<span class="pill">Pill</span>
<img src="/design/face-1.svg" alt="" width="64" height="64">
%%
.card { border-radius: 20px; padding: 8px; background: #d9ebeb; margin-bottom: 14px; }
.in { border-radius: 12px; padding: 16px; background: white; }
.pill { border-radius: 99px; background: #006666; color: white; padding: 6px 16px; }
img { border-radius: 50%; vertical-align: middle; margin-left: 12px; }
```

- `50%` on a square makes a circle.
- `99px` makes a pill, however high it gets.
- **Boxes inside boxes:** inner corner = outer corner minus the gap. 20 - 8 = 12. When both are 20, it looks swollen at the corners. Few people can say why, everyone feels it.

## Shadows are light
```live
<div class="bad">Dirt</div>
<div class="good">Light</div>
%%
body { background: #f3f6f6; display: flex; gap: 32px; padding: 24px; margin: 0; }
div { width: 110px; padding: 28px 0; text-align: center; background: white; border-radius: 14px; }
.bad { box-shadow: 0 0 10px black; }
.good { box-shadow: 0 1px 2px rgb(16 40 40 / 0.08), 0 10px 24px rgb(16 40 40 / 0.1); }
```

@art lines
{"title":"box-shadow: 0 10px 24px -4px rgb(0 0 0 / 0.1)","rows":[["0","To the side. Light comes from above, so zero"],["10px","Down"],["24px","How soft. About twice the distance"],["-4px","Smaller than the box. May be left out"],["rgb(0 0 0 / 0.1)","The colour. Very see-through"]]}
Down, soft and faint. That's nearly the whole secret.
@end

::: class
Hold your hand over the table under a lamp. Close to the table, the shadow is small and sharp. Lift it, and it becomes larger, softer and paler. A menu that floats high gets a big soft shadow. A card that lies flat gets almost none.
:::

Good shadows come in two parts: a tight one at the edge, a wide soft one below. And they aren't pure black but have a little of the colour of the ground.

## Outline is not border
```live
<button>Press Tab to reach me</button>
%%
button { font: inherit; padding: 12px 18px; border-radius: 10px; border: 1px solid #9fb0b6; background: white; }
button:focus-visible { outline: 3px solid #008080; outline-offset: 3px; }
```

| | `border` | `outline` |
|---|---|---|
| Takes room | Yes, things move | No, it lies on top |
| Single sides | Yes | No |
| For | The look | The focus ring |

If something jumps by one pixel when you hover, a border has appeared. Give it `border: 1px solid transparent` from the beginning.

## Border or shadow or colour?
Three ways to say "this is one thing":

```live
<div class="a">Line</div><div class="b">Shadow</div><div class="c">Ground</div><div class="d">All three</div>
%%
body { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; background: #fafcfc; }
div { padding: 20px; border-radius: 14px; background: white; }
.a { border: 1px solid #dfe7e8; }
.b { box-shadow: 0 6px 20px rgb(16 40 40 / 0.1); }
.c { background: #eaf2f2; }
.d { border: 2px solid #8aa; box-shadow: 0 4px 12px rgb(0 0 0 / 0.35); background: #eaf2f2; }
```

Each of the first three is enough. The fourth is a person with a belt, braces and a rope. Choose *one* for your page and stay with it.

::: mistake
Shadows on everything. When every card floats, nothing floats. Keep the shadow for what really lies above the page: menus, dialogs, the card under the mouse.
:::

### A "stupid" question: my shadow looks cheap. What am I doing wrong?
Probably three things: too dark, too tight, on all sides. Make it half as dark, twice as soft, and move it down. Then once more half as dark.

## Check yourself
::: ask The outer box has a radius of 24 and a padding of 10. What does the inner box get?
14.
:::
::: ask Why does the page jump when a border appears on hover?
The border takes room. Use `outline`, or a see-through border from the start.
:::
::: ask What makes a shadow look dirty?
Too dark, on all sides the same, too tight. Better: downwards, soft, about 10 percent.
:::
::: ask Interview: outline or border for focus?
`outline`. It takes no room, so nothing moves, and with `outline-offset` it stands off a little and is easy to see.
:::
::: try Rebuild the same card three times: with a line, with a shadow, with a ground. Which one fits your page?
There's no right answer. But there's one for *your* page, and it should be the same everywhere.
:::

::: remember
Thin pale lines. Inner corner = outer corner minus gap. Shadows fall down, soft and faint.
:::
