# The Box Model
part: Stage 1: Foundations
> Every element is a box with four layers. Understand them, and half of all layout puzzles disappear.
---
You order a cupboard, 200 cm wide, for a wall that's exactly 200 cm. It arrives, and it doesn't fit. "Without the side panels", says the seller. "Those are extra, 2 cm on each side." That's exactly how CSS sells you boxes. Once you know that, nothing surprises you any more.

## Everything is a box
@art nest
{"layers":[["margin","Distance to the neighbours. Always see-through"],["border","The frame"],["padding","Room inside. Has the background of the box"],["content","Your text or picture"]]}
From outside to inside. Learn this picture by heart.
@end

```live
<div class="box">Content</div>
<div class="box">Neighbour</div>
%%
body { background: #fff3dc; }
.box { width: 180px; padding: 20px; border: 6px solid #008080; margin: 16px; background: white; }
```

::: class
A framed photo on the wall. The photo is the *content*. The white card around it is the *padding*. The wood is the *border*. And the distance to the next photo is the *margin*. Too little margin, and the wall looks like a second-hand shop.
:::

## How wide is this box?
You wrote 180. Measured, it's 180 + 20 + 20 + 6 + 6 = **232 pixels**. By default `width` means only the *content*. That has annoyed everyone for years, so nearly every project begins with:

```css
*, *::before, *::after { box-sizing: border-box; }
```

Now `width` means the box up to its border, and the padding goes inwards:

```live
<div class="a">content-box: 200 + 40 + 8 = 248</div>
<div class="b">border-box: exactly 200</div>
%%
div { width: 200px; padding: 20px; border: 4px solid #008080; margin-bottom: 12px; }
.b { box-sizing: border-box; background: #e3f1f1; }
```

## Why does width: 100% overflow?
```live
<div class="phone"><div class="bad">width: 100% and padding</div></div>
<div class="phone"><div class="good">the same with border-box</div></div>
%%
.phone { width: 220px; border: 2px dashed #9fb0b6; margin-bottom: 24px; }
.phone > div { width: 100%; padding: 16px; background: rgb(0 128 128 / 0.2); }
.good { box-sizing: border-box; }
```

100 percent of the parent, *plus* padding, is more than 100 percent. That's the famous sideways scrolling on phones. Two cures: `border-box`, or leave out `width: 100%`. A `div` is as wide as its parent by itself.

## Short forms
| Written | Means |
|---|---|
| `padding: 16px` | All four sides |
| `padding: 8px 16px` | Top and bottom 8, left and right 16 |
| `padding: 8px 16px 24px` | Top 8, sides 16, bottom 24 |
| `padding: 1px 2px 3px 4px` | Clockwise from the top: top, right, bottom, left |
| `padding-inline: 16px` | Left and right |
| `padding-block: 8px` | Top and bottom |

## margin: auto
```live
<div class="page">I am in the middle</div>
%%
.page { max-width: 220px; margin: 0 auto; padding: 16px; background: #e3f1f1; text-align: center; }
```

`auto` takes the room that's left over. Left and right on `auto` share it fairly, and the box stands in the middle. For that there must *be* room left: a block without a width already fills everything, so nothing moves.

## Margins that melt together
```live
<p class="one">30 px margin below</p>
<p class="two">20 px margin above</p>
%%
p { background: #e3f1f1; padding: 8px; }
.one { margin: 0 0 30px; }
.two { margin: 20px 0 0; }
```

Between them are not 50 pixels but **30**. Vertical margins of neighbours *collapse*: the larger one wins. The reason is good: paragraphs shouldn't have double gaps. More about it in chapter 10. With `gap` in flexbox and grid this never happens.

## Padding or margin?
| Question | Take |
|---|---|
| Should the background reach there? | `padding` |
| Should a click there count? | `padding` |
| Distance to somebody else? | `margin`, or better `gap` in the parent |

::: mistake
Making a button bigger with margin. The button stays small, only the others go away. Things you tap need *padding*.
:::

### A "stupid" question: why is there white space around my whole page, although I wrote nothing?
The browser gives `body` a margin of 8 pixels. `body { margin: 0; }` takes it away. Nearly every project begins like that.

## Check yourself
::: ask width 300, padding 20, border 2, content-box. How wide?
300 + 40 + 4 = 344.
:::
::: ask Why does margin: auto centre some boxes and not others?
It needs a block with a width that's smaller than its parent. Then left and right share the rest.
:::
::: ask Two margins, 40 and 16, meet vertically. How much room?
40. They collapse, and the larger one counts.
:::
::: ask Interview: content-box or border-box?
`content-box` is the default: padding and border are added to the width. With `border-box`, the width includes them. Almost everyone sets it for all elements, because then sizes add up.
:::
::: try Press F12 on any page, click an element, and find the coloured box drawing.
Under *Computed* you see margin, border, padding and content with real numbers. Double-click one and change it. You'll need this picture every day.
:::

::: remember
Margin, border, padding, content. `border-box` everywhere. Vertical margins melt together.
:::
