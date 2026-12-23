# Colour Theory
part: Stage 4: Design taste
> One strong colour, many quiet ones, and a small system that makes every later decision easy.
---
## The box with 48 crayons
Remember the biggest box of crayons in class? The child who had it used all 48. The picture was loud. And the one with only a pencil and one red crayon made the picture that hung on the wall.

**A palette is mostly what you leave out.** Look at the pages you admire: nearly everything is white, grey and near-black. And then, at exactly one place, there's a colour.

```live
<div class="a"><h4>Next class</h4><p>React, 6 pm</p><b>Join</b><i>Details</i></div>
<div class="b"><h4>Next class</h4><p>React, 6 pm</p><b>Join</b><i>Details</i></div>
%%
body { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
div { border-radius: 14px; padding: 16px; }
h4, p { margin: 0 0 8px; }
b, i { display: inline-block; padding: 8px 14px; border-radius: 9px; font-style: normal; font-weight: 600; }
.a { background: #fff3a8; border: 3px solid #7e22ce; } .a h4 { color: #dc2626; } .a p { color: #2563eb; } .a b { background: #16a34a; color: white; } .a i { background: #f97316; color: white; }
.b { background: white; border: 1px solid #dfe7e8; } .b p { color: #5b6b73; } .b b { background: #006666; color: white; } .b i { color: #006666; }
```

## Three words for every colour
| Word | The question | Like |
|---|---|---|
| **Hue** | Which colour? | The place on the rainbow, 0 to 360 |
| **Saturation** | How strong? | Haldi powder, or haldi in milk |
| **Lightness** | How bright? | The lamp in the room |

That's exactly `hsl(hue saturation lightness)`. And three more that designers use: a **tint** is mixed with white, a **shade** with black, a **tone** with grey.

Most beginners' colours aren't wrong in hue. They're too *saturated*. Everything shines like a new toy. Go down with the saturation, and it grows up:

```live
<div><i style="background:hsl(180 100% 45%)"></i><i style="background:hsl(180 80% 32%)"></i><i style="background:hsl(182 60% 25%)"></i><i style="background:hsl(184 35% 22%)"></i></div>
%%
div { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
i { height: 72px; border-radius: 12px; }
```

## Colours have a temperature
Red, orange and yellow are **warm**: they come forward, say "here!", and make you hungry. Think of the signs of restaurants. Blue, green and teal are **cool**: they step back and calm down. Think of banks and hospitals.

That's a tendency, not a law. In India, red is wedding and luck, elsewhere debt and danger. So ask who will look at it.

## The wheel, and four safe ways through it
```live
<p>Monochromatic: one hue</p><div><i style="background:hsl(180 60% 20%)"></i><i style="background:hsl(180 60% 35%)"></i><i style="background:hsl(180 45% 60%)"></i><i style="background:hsl(180 45% 88%)"></i></div>
<p>Analogous: neighbours</p><div><i style="background:hsl(155 50% 35%)"></i><i style="background:hsl(180 60% 32%)"></i><i style="background:hsl(205 55% 40%)"></i></div>
<p>Complementary: opposite each other</p><div><i style="background:hsl(180 70% 28%)"></i><i style="background:hsl(20 75% 52%)"></i></div>
<p>Triadic: three corners</p><div><i style="background:hsl(180 55% 32%)"></i><i style="background:hsl(300 30% 45%)"></i><i style="background:hsl(45 80% 52%)"></i></div>
%%
p { margin: 10px 0 4px; font-size: 0.9rem; }
div { display: flex; gap: 6px; }
i { flex: 1; height: 38px; border-radius: 8px; }
```

- **Monochromatic** can't go wrong. Begin here.
- **Analogous** is calm, like a forest.
- **Complementary** is exciting. One of them large and quiet, the other tiny. Half and half, they fight.
- **Triadic** is difficult. For children's pages and festivals.

## 60, 30, 10
An old rule of interior decorators, and it works on screens too: 60 percent ground, 30 percent second colour, 10 percent accent.

::: class
The wall, the sofa, the cushion. Nobody paints the walls in the colour of the cushion. And yet that's exactly what happens when a "brand colour" is on the header, the footer, all the headings and every icon. Then nothing is a cushion any more.
:::

Your accent colour means: **here you can do something.** If you use it as decoration too, it loses its meaning.

## Grey isn't boring, it's the stage
Pure grey `#808080` looks dead beside a colour. Mix a *drop* of your main colour into every grey:

```live
<div class="a"><b>Pure greys</b><p>Secondary text</p></div><div class="b"><b>Greys with a drop of teal</b><p>Secondary text</p></div>
%%
body { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
div { padding: 18px; border-radius: 14px; }
p { margin: 4px 0 0; }
.a { background: #f2f2f2; border: 1px solid #ddd; color: #222; } .a p { color: #707070; }
.b { background: #f1f6f6; border: 1px solid #dce6e6; color: #172323; } .b p { color: #566a6a; }
```

Hardly anyone sees it. Everyone feels that it belongs together. For the same reason, text is rarely pure black: `#172323` on white is softer and still very easy to read.

## Build your system
Don't name colours after what they *are*, but after what they *do*:

```css
:root {
  --primary: #008080;      /* here you can act */
  --background: #ffffff;   /* the wall */
  --surface: #f5f8f8;      /* cards, sidebars */
  --text: #172323;         /* to be read */
  --muted: #5b6b6b;        /* to be read later */
  --border: #e1e9e9;       /* to separate */
  --success: #15803d;      /* it worked */
  --danger: #dc2626;       /* careful, final */
}
```

```live
<article><small>Evening batch</small><h3>Fees are due on Monday</h3><p>Pay by UPI or at the desk.</p><button>Pay ₹1,500</button><span class="ok">January is paid</span><span class="no">March is overdue</span></article>
%%
:root { --primary: #006d6d; --background: #ffffff; --surface: #f5f8f8; --text: #172323; --muted: #5b6b6b; --border: #e1e9e9; --success: #15803d; --danger: #c22121; }
body { background: var(--surface); color: var(--text); }
article { background: var(--background); border: 1px solid var(--border); border-radius: 16px; padding: 20px; max-width: 340px; }
small, p { color: var(--muted); } h3, p { margin: 2px 0 12px; }
button { font: inherit; font-weight: 600; background: var(--primary); color: white; border: 0; padding: 10px 18px; border-radius: 10px; }
span { display: block; margin-top: 10px; font-weight: 600; font-size: 0.9rem; } .ok { color: var(--success); } .no { color: var(--danger); }
```

Change `--primary` to `#7c2d12` and `--surface` to `#faf6f2`. A second later it's a different company. That's what a system is for.

**Semantic colours** have a fixed meaning: green for done, red for danger, amber for "look here", blue for information. If your brand is red, take care that your main button doesn't look like *Delete*.

## Can you read it?
| Contrast | For |
|---|---|
| 4.5 to 1 | Normal text |
| 3 to 1 | Large text, icons, borders of fields |
| 7 to 1 | The strict level, AAA |

White on `#008080` has 4.8 to 1: enough. White on a lighter teal such as `#1a9c9c` has 3.3: too little for text. Don't guess. Click on the colour in the F12 tools, the number is there.

::: mistake
Choosing colours on a white, empty page. A colour looks different on each ground, and large areas look stronger than small ones. Always try it on a real card with real words.
:::

### A "stupid" question: where do I get my first colour from?
From a photo. Take one of the place, the food, the people it's about, and pick a *quiet* corner of it: the shadow on a wall, a leaf, an old door. Not the brightest spot. Everything real already fits together.

## Check yourself
::: ask Your page looks childish. Which of the three numbers do you change first?
Saturation. Down.
:::
::: ask What does 60-30-10 mean?
Mostly ground, some second colour, very little accent.
:::
::: ask Why --danger and not --red?
The name says the job. If the red becomes an orange tomorrow, the name is still right.
:::
::: ask Interview: how do you choose colours for a new product?
One main colour for actions, a row of greys with a hint of it, and semantic colours for success, warning and danger. Names by role, contrast of at least 4.5 to 1, and dark mode with the same names.
:::
::: try Rebuild the card above for a bakery, a bank and a yoga studio. Only the eight variables may change.
Show them to somebody without the names. If they guess right, you've understood colour.
:::

::: remember
Leave out. One colour for "act here". Greys with a drop of it. Names by job. And measure the contrast.
:::
