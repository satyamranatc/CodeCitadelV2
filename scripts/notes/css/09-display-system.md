# The Display System
part: Stage 1: Foundations
> block, inline, inline-block, none, flex and grid: the one property that decides how a box behaves.
---
In the train there are people who take a whole bench for themselves. Others squeeze into the smallest gap. And some bring a suitcase that has exactly one size. You recognise them at once by the way they sit down. HTML elements have such characters too, and `display` can change them.

## Two characters
```live
<p>A paragraph is a block.</p>
<p>And <a href="#x">a link</a> or <strong>bold text</strong> is inline.</p>
%%
p { background: #e3f1f1; }
a, strong { background: #ffe2b8; }
```

| | `block` | `inline` | `inline-block` |
|---|---|---|---|
| New line | Yes | No | No |
| Width | As wide as the parent | As wide as the words | As wide as the content |
| `width`, `height` | Work | Do nothing | Work |
| Margin above and below | Works | Does nothing | Works |
| Examples | `div`, `p`, `h1`, `section` | `a`, `span`, `strong` | `button` |

::: class
A block is somebody who takes the whole bench. An inline element is somebody who squeezes in between. And an inline-block squeezes in too, but brings a suitcase of a fixed size.
:::

## The link that won't grow
```live
<a class="a" href="#1">inline</a>
<br><br><br>
<a class="b" href="#2">inline-block</a>
%%
a { background: #006666; color: white; padding: 14px 20px; width: 200px; border-radius: 8px; text-decoration: none; }
.b { display: inline-block; box-sizing: border-box; text-align: center; }
```

The first one ignores `width`. Its padding is painted above and below but pushes nobody away, so it lies over the lines around it. A link that should look like a button needs `inline-block` or `inline-flex`.

## Outside and inside
`display` really answers two questions:

@art compare
{"left":{"title":"Outside","sub":"How do I behave among my brothers?","points":["block: my own line","inline: in the line"]},"right":{"title":"Inside","sub":"How do my children stand?","points":["flow: normal, one below the other","flex: in a row or a column","grid: in rows and columns"]}}
flex means: outside block, inside flex. inline-flex: outside inline, inside flex.
@end

```live
<div class="flex"><i>1</i><i>2</i><i>3</i></div>
<div class="grid"><i>1</i><i>2</i><i>3</i><i>4</i></div>
%%
i { background: #008080; color: white; padding: 10px 16px; font-style: normal; border-radius: 6px; }
.flex { display: flex; gap: 8px; margin-bottom: 20px; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
```

One word on the *parent*, and all children stand differently. Chapters 12 and 13 are about these two.

## Four ways to disappear
```live
<p>Before <b class="a">display none</b> after</p>
<p>Before <b class="b">visibility hidden</b> after</p>
<p>Before <b class="c">opacity 0</b> after</p>
%%
.a { display: none; }
.b { visibility: hidden; }
.c { opacity: 0; }
```

| | Its place | Can be clicked | Read aloud |
|---|---|---|---|
| `display: none` | Closed up | No | No |
| `visibility: hidden` | Stays empty | No | No |
| `opacity: 0` | Stays empty | **Yes** | Yes |
| The class `.only-heard` | None | - | Yes |

::: mistake
Fading out a menu with `opacity: 0` and nothing else. It's invisible but still lies there, and people click on a ghost. Add `visibility: hidden`.
:::

## The gap below a picture
```live
<div><img src="/design/photo-3.svg" alt="" width="160"></div>
<div><img class="ok" src="/design/photo-3.svg" alt="" width="160"></div>
%%
div { background: #f2b705; margin-bottom: 14px; width: 160px; }
.ok { display: block; }
```

Do you see the yellow line under the first one? A picture is inline and stands on the line like a letter. Below it there's room for the tail of a *g*. `display: block` takes it away. So this belongs at the top of every stylesheet:

```css
img, svg, video { display: block; max-width: 100%; height: auto; }
```

### A "stupid" question: does display: flex make the element itself flexible?
No, and nearly everyone thinks so at first. It changes how the *children* sit. The parent says "sit in a row", and the children do it.

## Check yourself
::: ask Why doesn't width work on a span?
A `span` is inline, and inline boxes are as wide as their words. Give it `inline-block`.
:::
::: ask display: none or visibility: hidden?
With `none` the place closes up. With `hidden` it stays empty. Both are out of reach for the mouse and for screen readers.
:::
::: ask A thin strip under your image. What is it?
The room for letters that hang below the line. Make the image `display: block`.
:::
::: ask Interview: what does display: flex change, and on whom?
The element itself becomes a block outside. Its direct children become flex items and stand along an axis. Grandchildren don't notice.
:::
::: try Make a row of five tags out of span, with a fixed height of 32 pixels.
`inline-flex` with `align-items: center`, then the text also stands in the middle of its tag.
:::

::: remember
Block takes the line, inline squeezes in. `flex` and `grid` go on the parent. And `opacity: 0` is still there.
:::
