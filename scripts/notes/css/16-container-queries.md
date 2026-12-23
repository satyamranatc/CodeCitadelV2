# Container Queries
part: Stage 3: Responsive design
> A card that looks at its own parent and not at the whole screen.
---
## The same shirt in two rooms
You've built a beautiful course card. On the start page it has lots of room: picture left, text right. Then somebody puts the same card into the narrow sidebar. The screen is large, so the media query says "large!", and the card squeezes picture and text into 200 pixels.

The question was wrong. The card asked: *how big is the city?* It should have asked: **how big is my room?**

```live sizes
<div class="page"><div class="main"><article><img src="/design/photo-4.svg" alt=""><div><b>CSS from zero</b><p>8 weeks, evenings</p></div></article></div><div class="side"><article><img src="/design/photo-4.svg" alt=""><div><b>CSS from zero</b><p>8 weeks, evenings</p></div></article></div></div>
%%
.page { display: grid; gap: 16px; }
@media (min-width: 700px) { .page { grid-template-columns: 2.6fr 1fr; align-items: start; } }
.main, .side { container-type: inline-size; }
article { border: 1px solid #dfe7e8; border-radius: 14px; overflow: hidden; }
img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; display: block; }
article div { padding: 12px; }
p { margin: 0; color: #5b6b73; }
@container (min-width: 320px) {
  article { display: grid; grid-template-columns: 40% 1fr; align-items: center; }
  img { aspect-ratio: 1; }
}
```

Choose *Laptop*. The same card, twice, on the same screen: lying in the wide room, standing in the narrow one.

## Two steps, no more
```css
/* 1. Say who is the room */
.main, .side { container-type: inline-size; }

/* 2. Ask the room */
@container (min-width: 320px) { article { display: grid; } }
```

`inline-size` means: ask me for my width. The question goes to the **nearest** ancestor that's a container.

::: mistake
Making the card itself the container, and then trying to change the card. An element can't ask itself, only its descendants can ask it. Otherwise it would go in circles: wide, so make it narrow, so it's narrow, so make it wide. Put a box around it.
:::

::: class
A tailor who measures the wall instead of the person will never make a shirt that fits. Media queries measure the building. Container queries measure the person.
:::

## Rooms with names
If there are containers inside containers, give the one you mean a name:

```css
.sidebar { container: sidebar / inline-size; }   /* name / type */

@container sidebar (width < 240px) {
  .label { display: none; }   /* only icons in the narrow bar */
}
```

## Units that belong to the room
| Unit | 1 percent of |
|---|---|
| `cqi` | the width of the container, in the direction of writing |
| `cqw` | the width of the container |
| `cqh` | its height, only with `container-type: size` |

```live
<div class="box w"><h4>Grows with its box</h4></div>
<div class="box n"><h4>Grows with its box</h4></div>
%%
.box { container-type: inline-size; background: #e3f1f1; border-radius: 12px; padding: 12px; margin-bottom: 10px; }
.n { width: 45%; }
h4 { margin: 0; font-size: clamp(0.9rem, 8cqi, 2rem); }
```

## Who takes care of what?
| | `@media` | `@container` |
|---|---|---|
| Asks | The window, the device | The parent |
| For | The plan of the page: sidebar or not | The parts: cards, menus, tables |
| Also knows | Dark mode, mouse, motion | Only its size, and values of variables |

Think of a page as furniture in a house. The *house* asks about the plot of land: media query. The *furniture* asks about its room: container query. Then you can carry a piece of furniture into any room. That's exactly what a component in React should be able to do.

### A "stupid" question: do I still need media queries?
Yes. For the big plan and for what only the device knows. But your components will need fewer and fewer.

## Check yourself
::: ask What does container-type: inline-size do?
It makes the element a room that others inside may ask for its width.
:::
::: ask Why can't an element ask itself?
Its size would depend on the answer, and the answer on its size. A circle.
:::
::: ask A card is in the sidebar and in the main area. Media or container query?
Container query. Both are on the same screen, but in different rooms.
:::
::: ask Interview: why are container queries important for components?
A component doesn't know where it will be used. With container queries it adapts to the place it gets, and works in every page without extra classes.
:::
::: try Build a weather card: below 200 pixels only the temperature, from 200 the name of the city, from 350 the next three days.
Put three of them into a grid with different widths. No media query allowed.
:::

::: remember
Don't measure the city, measure the room. Container around it, question inside. The page asks the window, the part asks its parent.
:::
