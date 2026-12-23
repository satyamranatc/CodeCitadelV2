# Normal Document Flow
part: Stage 2: Layout engineering
> What the browser does before you do anything: blocks, lines, melting margins, overflow and natural sizes.
---
## First watch, then push
You move into a new flat. Before you carry the cupboard anywhere, you look: where's the door, where does the light come in? Most layout trouble comes from people who push at once.

The browser already has a plan. It's called **normal flow**, and it's surprisingly good:

```live
<h3>Python batch</h3>
<p>Six students, one teacher, and a lot of chai.</p>
<p>We meet <b>on Monday</b> and <b>on Thursday</b>.</p>
<ul><li>Bring a notebook</li><li>Bring a question</li></ul>
```

No CSS, and yet it's readable on every phone. Blocks lie one below the other, like floors of a building. Words run in lines, like people in a queue, and turn at the wall.

So the question is never "how do I place everything?" It's: **where do I want something different from what happens by itself?** Bas utna hi CSS likho.

## Width from outside, height from inside
This one sentence explains half of all surprises:

@art compare
{"left":{"title":"Width","sub":"The parent decides","points":["A block fills its parent","It flows from top to bottom of the family tree","Always known"]},"right":{"title":"Height","sub":"The content decides","points":["As high as what's inside","It flows from the inside out","Known only at the end"]}}
That's why width: 50% works and height: 50% often doesn't.
@end

Parents hand down the width like a budget. The height is the bill at the end: nobody knows it before everyone has ordered.

::: mistake
Giving a card `height: 200px`. Today the text fits. Tomorrow somebody writes a longer name, or sets larger letters, and the text runs out at the bottom. Use `min-height`, and let it grow.
:::

## Margins that melt
Two people stand in a queue. One wants a metre of distance, the other wants two. How far apart do they stand? Two metres, not three. Both are happy.

```live
<div class="card"><h4>Heading, 24 below</h4><p>Paragraph, 16 above. Together: 24.</p></div>
%%
.card { background: #e3f1f1; padding: 12px; }
h4 { margin: 0 0 24px; background: white; }
p { margin: 16px 0 0; background: white; }
```

That's **margin collapsing**. It happens:

1. Between two neighbours, one above the other.
2. Between a parent and its first or last child, if nothing lies between them: no padding, no border.

The second one is the famous ghost:

```live
<div class="a"><p>My margin runs out at the top</p></div>
<div class="b"><p>Mine stays inside</p></div>
%%
body { background: #fff3dc; margin: 0; padding: 1px 0; }
div { background: #bfe0e0; margin-bottom: 16px; }
p { margin: 24px 0; background: white; }
.b { display: flow-root; }
```

You wanted room *inside* the box and got it *outside*. `display: flow-root` closes the box, so nothing leaks out. Padding would do it too.

It doesn't happen sideways, and never in flex or grid. That's one more reason why `gap` is so pleasant.

## When something doesn't fit
```live
<div class="v">visible: Theverylongwordwithoutspaces runs out</div>
<div class="h">hidden: Theverylongwordwithoutspaces is cut</div>
<div class="a">auto: Theverylongwordwithoutspaces scrolls</div>
<div class="w">wrap: Theverylongwordwithoutspaces breaks</div>
%%
div { width: 130px; border: 2px solid #008080; padding: 6px; margin-bottom: 12px; }
.h { overflow: hidden; }
.a { overflow: auto; }
.w { overflow-wrap: anywhere; }
```

| Value | What happens |
|---|---|
| `visible` | It runs out. The default |
| `hidden` | It's cut off. Still there, nobody can reach it |
| `auto` | A scrollbar, only when needed |
| `clip` | Cut, and not even a script can scroll it |

People write long emails, long links, long surnames. `overflow-wrap: anywhere` where strangers type is like an umbrella: you're glad on the one day you need it.

## The natural size
Ask a paragraph: how wide would you *like* to be?

```live
<div class="min">Learn to code in Indore</div>
<div class="max">Learn to code in Indore</div>
<div class="fit">Learn to code in Indore</div>
%%
div { background: #e3f1f1; padding: 8px; margin-bottom: 10px; }
.min { width: min-content; }
.max { width: max-content; }
.fit { width: fit-content; }
```

- `min-content`: as narrow as possible. The longest word decides.
- `max-content`: everything on one line, even if it runs out of the screen.
- `fit-content`: like max, but never wider than the parent. The polite one.

These are **intrinsic sizes**: the size comes from what's inside. Remember the word. It comes back in grid.

### A "stupid" question: why does the page scroll sideways?
Not stupid at all, everyone asks it. Something is wider than the screen: a picture without `max-width: 100%`, a fixed `width: 500px`, a long word, or `100vw` with a scrollbar beside it. Chapter 31 shows how to catch the culprit in ten seconds.

## Check yourself
::: ask Who decides the width of a block, and who its height?
The parent decides the width, the content decides the height.
:::
::: ask Margins of 40 and 25 meet. What's the distance?
40. The larger one wins.
:::
::: ask Your box has a coloured ground, and the first paragraph pushes the whole box down. Why?
The paragraph's margin runs out through the top edge of the parent. `display: flow-root` or a little padding keeps it in.
:::
::: ask Interview: what is a block formatting context?
A closed area for layout. Margins don't leak out of it, and floats stay inside. You make one with `display: flow-root`, or it comes by itself with `overflow: auto`, flex and grid items.
:::
::: try Take away all layout CSS from a page of yours. Then put back one line at a time.
Ask before each line: what's wrong without it? You'll find lines that nobody ever needed.
:::

::: remember
First look what happens by itself. Width comes from outside, height from inside. And don't fix a height.
:::
