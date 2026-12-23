# CSS Grid
part: Stage 2: Layout engineering
> Rows and columns at the same time: galleries, dashboards, bento boxes and magazine pages.
---
## A thali has a plan
A thali isn't a heap. There's the big place for the rice, small bowls around it, the sweet in the corner. Somebody decided first **where the places are**, and only then put the food in.

That's the difference to flexbox. There the *things* decide, and the row adapts. In grid, *you* draw the places first.

```live
<div class="thali"><i>Rice</i><i>Dal</i><i>Sabzi</i><i>Raita</i><i>Roti</i><i>Jalebi</i></div>
%%
.thali { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 10px; }
i { background: #e3f1f1; padding: 18px 10px; text-align: center; border-radius: 10px; font-style: normal; }
```

Three columns, the first twice as wide. There are no rows in the code: grid makes as many as it needs.

## The words, once
| Word | On the thali |
|---|---|
| **Track** | A whole column or a whole row |
| **Line** | The edges between them. Three columns have *four* lines |
| **Cell** | One place |
| **Area** | Several cells as one |
| **Gap** | The distance between them. Also called gutter |

## fr: a share of what's left
```live
<div class="a"><i>120px</i><i>1fr</i></div>
<div class="b"><i>1fr</i><i>2fr</i><i>1fr</i></div>
%%
div { display: grid; gap: 8px; margin-bottom: 10px; }
.a { grid-template-columns: 120px 1fr; }
.b { grid-template-columns: 1fr 2fr 1fr; }
i { background: #008080; color: white; padding: 12px; border-radius: 8px; font-style: normal; text-align: center; }
```

First the fixed things are paid for, then `fr` shares the rest. Don't use percentages here: 50% + 50% + gap is more than 100%, and there's your sideways scrolling. `fr` has already taken away the gap.

`repeat(3, 1fr)` is short for `1fr 1fr 1fr`.

## The most useful line in all of CSS
Narrow and widen the example: choose Phone, Tablet, Laptop.

```live sizes
<div class="shop"><i>1</i><i>2</i><i>3</i><i>4</i><i>5</i><i>6</i></div>
%%
.shop { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }
i { background: #e3f1f1; padding: 32px 0; text-align: center; border-radius: 12px; font-style: normal; }
```

No media query. Read it aloud, slowly:

@art lines
{"title":"repeat(auto-fill, minmax(150px, 1fr))","rows":[["repeat(...)","Make columns"],["auto-fill","as many as fit"],["minmax(150px, ...)","none narrower than 150 pixels"],["1fr","and share what's left, so there's no gap at the end"]]}
Four small thoughts, and every shop in the world has its product list.
@end

`auto-fill` keeps empty places free. `auto-fit` closes them, so three cards become as wide as the row. You only see the difference when there are few items.

On a very small phone, 300px may be too much. `minmax(min(300px, 100%), 1fr)` says: at most as wide as the parent.

## From line to line
```live
<div class="g"><i class="wide">Wide</i><i>2</i><i>3</i><i class="tall">Tall</i><i>5</i><i>6</i></div>
%%
.g { display: grid; grid-template-columns: repeat(3, 1fr); grid-auto-rows: 56px; gap: 8px; }
i { background: #e3f1f1; border-radius: 10px; font-style: normal; display: grid; place-items: center; }
.wide { grid-column: 1 / 3; background: #008080; color: white; }
.tall { grid-row: span 2; background: #b45309; color: white; }
```

- `grid-column: 1 / 3` is from line 1 to line 3, so *two* columns.
- `span 2` says: two places, wherever you are.
- `1 / -1` is from the first to the last line, the whole width.

::: mistake
Thinking of `1 / 3` as "column 1 to column 3". The numbers are the *lines*, like the edges of tiles. Three tiles, four edges.
:::

## Draw your page with words
```live sizes
<div class="app"><header>Header</header><nav>Menu</nav><main>Content</main><aside>Today</aside></div>
%%
.app { display: grid; gap: 10px; grid-template-areas: "head" "main" "side" "menu"; }
header { grid-area: head; } nav { grid-area: menu; } main { grid-area: main; min-height: 90px; } aside { grid-area: side; }
.app > * { background: #e3f1f1; border-radius: 10px; padding: 14px; }
@media (min-width: 700px) {
  .app {
    grid-template-columns: 160px 1fr 200px;
    grid-template-areas:
      "menu head head"
      "menu main side";
  }
}
```

You *see* the plan in the code. On the phone the menu goes to the bottom, where the thumb is. The HTML stayed the same.

## Alignment
| Property | Moves |
|---|---|
| `justify-items`, `align-items` | Each thing in its cell |
| `place-items: center` | Both at once. The shortest way to the middle |
| `justify-content`, `align-content` | The whole grid in its box |
| `justify-self`, `align-self` | A single one |

## Subgrid: children who follow the big plan
Three cards. The titles have different lengths, and the prices stand at different heights. It looks careless:

```live sizes
<div class="row">
  <article><h4>Python</h4><p>Twelve weeks</p><b>₹1,500</b></article>
  <article><h4>Web development with React and Node</h4><p>Sixteen weeks, two projects</p><b>₹2,000</b></article>
  <article><h4>SQL</h4><p>Six weeks</p><b>₹900</b></article>
</div>
%%
.row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
article { display: grid; grid-row: span 3; grid-template-rows: subgrid; gap: 6px; border: 1px solid #dfe7e8; border-radius: 12px; padding: 12px; }
h4, p { margin: 0; }
p { color: #5b6b73; }
```

With `subgrid`, the cards take over the rows of the parent. All prices stand on one line. Delete that line and watch.

## Bento: the box with many compartments
```live sizes
<div class="bento"><i class="a">12 weeks to your first job</i><i>4.9 stars</i><i>8 per batch</i><i class="b">Real projects</i></div>
%%
.bento { display: grid; grid-template-columns: repeat(2, 1fr); grid-auto-rows: 96px; gap: 10px; }
i { font-style: normal; font-weight: 600; background: #eef5f5; border-radius: 18px; padding: 16px; }
.a { grid-column: 1 / -1; background: #006666; color: white; font-size: 1.3rem; }
.b { grid-column: 1 / -1; }
@media (min-width: 700px) {
  .bento { grid-template-columns: repeat(4, 1fr); }
  .a { grid-column: span 2; grid-row: span 2; }
  .b { grid-column: span 2; }
}
```

Apple shows its products like this. One compartment is large: that's the message. The others are small: those are the proofs. If all are equally large, it's only a table without words.

### A "stupid" question: flexbox or grid?
Ask who decides. The *content* decides, in one direction: flexbox. *You* decide, in two directions: grid. A page is usually both: grid for the rooms, flexbox for the things on the shelf.

## Check yourself
::: ask Four columns. How many lines?
Five.
:::
::: ask What does minmax(200px, 1fr) say?
At least 200 pixels, and otherwise an equal share of the rest.
:::
::: ask How does something reach across the full width of the grid?
`grid-column: 1 / -1`.
:::
::: ask Interview: auto-fill or auto-fit?
Both make as many columns as fit. With `auto-fill`, empty columns stay. With `auto-fit` they fall to zero, and the items there grow into the room.
:::
::: try Build a photo gallery in which every fifth picture is twice as wide and twice as high.
`:nth-child(5n)` with `span 2` twice. `grid-auto-flow: dense` fills the holes, but it changes the order, so only for pictures.
:::

::: remember
First the plan, then the things. `fr` instead of percent. `repeat(auto-fill, minmax(…, 1fr))`. Numbers are lines, not columns.
:::
