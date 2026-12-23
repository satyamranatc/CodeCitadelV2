# Modern Layout Techniques
part: Stage 2: Layout engineering
> Which tool for which job, pictures that never look squeezed, and boxes that work in every language.
---
## How a carpenter thinks
A beginner with a hammer sees nails everywhere. A carpenter looks at the wood first, and then reaches for a tool. This chapter teaches you to look at the wood.

Take any design and ask four questions:

@art flow
{"items":[["Is it fine the way it falls by itself?","Then do nothing. Normal flow"],["A row or a column, and the content decides the sizes?","Flexbox"],["Rows and columns that belong together?","Grid"],["Does it lie on top of something else?","position, dialog or popover"]]}
From the simplest to the strongest. Most boxes on a page need no more than the first two.
@end

## Boxes in boxes
Real pages are layouts inside layouts. Can you see all three here?

```live
<section>
  <article><img src="/design/photo-1.svg" alt=""><div class="t"><b>Trek to Patalpani</b><p>Sunday, 6 am</p></div><footer><span>8 seats</span><button>Join</button></footer></article>
  <article><img src="/design/photo-2.svg" alt=""><div class="t"><b>Evening at the lake</b><p>Friday, 5 pm, bring your own guitar</p></div><footer><span>3 seats</span><button>Join</button></footer></article>
</section>
%%
section { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
article { display: flex; flex-direction: column; border: 1px solid #dfe7e8; border-radius: 14px; overflow: hidden; }
img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; }
.t { padding: 12px; flex: 1; }
p { margin: 2px 0 0; color: #5b6b73; font-size: 0.9rem; }
footer { display: flex; justify-content: space-between; align-items: center; padding: 0 12px 12px; }
button { font: inherit; border: 0; background: #006666; color: white; border-radius: 8px; padding: 6px 12px; }
```

Grid for the cards. A flex column in each card, so the button is always at the bottom. A flex row in the footer. You never need one clever trick for everything, but a simple one for each level.

## Pictures that behave
Users upload tall photos, wide ones, screenshots. Your card is always the same. Without help, faces become as wide as pumpkins:

```live
<figure><img class="fill" src="/design/face-1.svg" alt=""><figcaption>fill, the default</figcaption></figure>
<figure><img class="cover" src="/design/face-1.svg" alt=""><figcaption>cover</figcaption></figure>
<figure><img class="contain" src="/design/face-1.svg" alt=""><figcaption>contain</figcaption></figure>
%%
body { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
figure { margin: 0; }
img { width: 100%; height: 70px; background: #e3f1f1; border-radius: 10px; }
.cover { object-fit: cover; }
.contain { object-fit: contain; }
figcaption { font-size: 0.8rem; color: #5b6b73; }
```

- `aspect-ratio: 16 / 9` gives the box its shape.
- `object-fit: cover` lets the picture fill it, and cuts off the rest.
- `object-position: top` says what must not be cut off. For portraits, that's the head.

These three together are the standard for every card picture.

## Sizes that come from the content
```live
<div class="form"><label>Name</label><input><label>Date of birth</label><input><label>City</label><input></div>
%%
.form { display: grid; grid-template-columns: max-content 1fr; gap: 10px 14px; align-items: center; max-width: 360px; }
input { font: inherit; padding: 8px; border: 1px solid #b9c8cc; border-radius: 8px; min-width: 0; }
```

The first column is exactly as wide as the longest label. Nobody measured it. If somebody writes "Mother's maiden name" tomorrow, it still fits. That's what good engineering feels like: tomorrow doesn't break it.

`fit-content(200px)` does the same with a limit: as wide as needed, 200 at most.

## start and end instead of left and right
In Urdu and Arabic, people read from the right. If you wrote `margin-left`, the icon is suddenly on the wrong side of the word. Logical properties don't think in left and right, but in *start* and *end*:

```live
<p class="n">Read this first</p>
<p class="n" dir="rtl">پہلے یہ پڑھیں</p>
%%
.n { border-inline-start: 4px solid #008080; padding-inline-start: 12px; background: #f3f8f8; padding-block: 10px; }
```

| Old | New |
|---|---|
| `margin-left`, `margin-right` | `margin-inline-start`, `margin-inline-end` |
| `padding-top` and `-bottom` | `padding-block` |
| `width`, `height` | `inline-size`, `block-size` |
| `left: 0; right: 0` | `inset-inline: 0` |

`margin-inline: auto` and `padding-block: 24px` are simply shorter too. That's why many use them even if they'll never write Urdu.

## Columns like in a newspaper
```live
<div class="paper"><p>The first tea of the day is made before the sun is up. By six, the shop near the station has sold forty cups, and the driver of the first bus has had two of them.</p><p>Nobody here has a menu. You raise a finger for one, two fingers for two, and the boy already knows how sweet you like it.</p></div>
%%
.paper { columns: 150px 3; column-gap: 24px; column-rule: 1px solid #d5dde0; }
p { margin: 0 0 12px; }
```

"About 150 wide, three at most." Good for short lists and small text. On a phone it falls back to fewer columns by itself. Use `break-inside: avoid` so that a card isn't cut in two.

::: mistake
Newspaper columns for a long article. The reader gets to the bottom and has to scroll all the way up again for the second column. A newspaper doesn't have a scrollbar.
:::

### A "stupid" question: what about float?
You'll meet it in old code. `float` lets text flow around a picture, and that's still its job. Fifteen years ago whole pages were built with it because there was nothing else. You don't have to do that any more. Enjoy it.

## Check yourself
::: ask A card's button should always stand at the bottom, however short the text is. How?
The card is a flex column, and the text gets `flex: 1`.
:::
::: ask Which three lines does every card picture need?
`width: 100%`, `aspect-ratio`, `object-fit: cover`.
:::
::: ask What does max-content do for a column of labels?
It's as wide as the longest label.
:::
::: ask Interview: what are logical properties for?
They follow the direction of writing instead of the screen. A layout with `inline-start` works from left to right and from right to left, without a second stylesheet.
:::
::: try Open a food delivery app. Take one card and draw all its boxes on paper.
Write F or G beside each box. When you've done that for ten cards, you won't have to think any more.
:::

::: remember
Look at the wood first. Grid for the rooms, flex for the shelf. And sizes that come from the content don't break tomorrow.
:::
