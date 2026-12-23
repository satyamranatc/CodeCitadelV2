# Colours and Backgrounds
part: Stage 1: Foundations
> HEX, RGB, HSL and OKLCH, colours you can see through, gradients, and pictures behind text.
---
Your aunt calls from the shop: "Which red should I take?" - "Well, red." - "There are eleven here." With words we can't talk about colours exactly. A computer can, because for it every colour is a few numbers. And once you know what the numbers mean, you can also *turn* them.

## One colour, five spellings
```live
<p style="background: #008080">#008080</p>
<p style="background: rgb(0 128 128)">rgb(0 128 128)</p>
<p style="background: hsl(180 100% 25%)">hsl(180 100% 25%)</p>
<p style="background: teal">teal</p>
%%
p { color: white; padding: 10px 14px; margin: 0; font-family: monospace; }
```

| Way | How it thinks |
|---|---|
| `#008080` | Red, green, blue, two signs each, 00 to ff. Good for copying |
| `rgb(0 128 128)` | The same in normal numbers, 0 to 255 |
| `hsl(180 100% 25%)` | *Hue* on a circle, *saturation*, *lightness*. Good for thinking |
| `oklch(0.54 0.09 195)` | Like hsl, but as the eye really sees brightness. Good for whole palettes |

With `hsl` you can guess. "The same, but lighter" means: raise the last number.

```live
<div class="row"><i></i><i></i><i></i><i></i><i></i></div>
%%
.row { display: flex; }
i { flex: 1; height: 56px; }
i:nth-child(1) { background: hsl(180 60% 92%); }
i:nth-child(2) { background: hsl(180 45% 75%); }
i:nth-child(3) { background: hsl(180 60% 42%); }
i:nth-child(4) { background: hsl(180 100% 25%); }
i:nth-child(5) { background: hsl(180 100% 13%); }
```

One hue, five lightnesses. That's already a small palette. Chapter 21 makes a real system of it.

## See-through colours
```live
<div class="photo"><p class="a">Alpha: only the ground is thin</p><p class="b">Opacity: everything is thin</p></div>
%%
.photo { background: url(/design/photo-1.svg) center / cover; padding: 24px; border-radius: 12px; }
p { padding: 12px; margin: 0 0 12px; color: #172323; }
.a { background: rgb(255 255 255 / 0.8); }
.b { background: white; opacity: 0.5; }
```

The number after the slash is the *alpha*: 0 is glass, 1 is solid. `opacity` makes the whole element see-through, with its text. Usually you want alpha.

## currentColor
The word `currentColor` means: the text colour of this element. One change, and frame and icon follow:

```live
<span class="tag">New</span> <span class="tag red">Full</span>
%%
.tag { color: #006666; border: 1.5px solid currentColor; padding: 4px 12px; border-radius: 99px; font-weight: 600; }
.red { color: #b3261e; }
```

## Gradients
```live
<div class="a">linear</div>
<div class="b">radial</div>
<div class="c">hard edge</div>
%%
div { height: 72px; border-radius: 12px; margin-bottom: 10px; padding: 12px; box-sizing: border-box; color: white; }
.a { background: linear-gradient(135deg, #008080, #004d4d); }
.b { background: radial-gradient(circle at 20% 20%, #1a9c9c, #004d4d); }
.c { background: linear-gradient(90deg, #008080 40%, #b45309 40%); }
```

A gradient is a *picture* for CSS, not a colour. So it goes into `background` or `background-image`, never into `background-color`.

Good gradients are quiet: two neighbours on the colour circle, or the same hue lighter and darker. Purple to pink on every button is how you recognise a page nobody thought about.

## Pictures behind something
```live
<div class="hero"><h2>Evening on the lake</h2></div>
%%
.hero {
  min-height: 170px; border-radius: 14px; display: flex; align-items: end; padding: 16px;
  background: linear-gradient(transparent, rgb(0 0 0 / 0.7)), url(/design/photo-2.svg) center / cover no-repeat;
}
h2 { color: white; margin: 0; }
```

| Property | What for |
|---|---|
| `background-size: cover` | Fill the box, cut off the rest |
| `background-size: contain` | Show all of it, leave gaps |
| `background-position: center` | Which part stays visible |
| `background-repeat: no-repeat` | Not like tiles |

Several backgrounds are separated by commas, and the first lies on top. The dark gradient here makes the white words readable whatever the photo shows.

::: class
Text on a photo is chalk on a wall with posters. In some places you can read it, in others not. The dark gradient is the board you hang in front of the posters.
:::

If the picture has a *meaning*, it belongs into the HTML as `img` with `alt`. A background is decoration, and nobody reads it aloud.

::: mistake
Light grey text on white because it looks "elegant". On your bright screen, perhaps. On a cheap phone in the sun there's an empty page. Contrast of at least 4.5 to 1. F12 shows it when you click on the colour.
:::

### A "stupid" question: do I have to know these HEX codes by heart?
Nobody does. You know white, black, and perhaps your main colour. For the rest there's the colour picker in F12. Click on the little square.

## Check yourself
::: ask What is the difference between opacity: 0.5 and an alpha of 0.5?
`opacity` makes the element with everything in it see-through. Alpha concerns only this one colour.
:::
::: ask In hsl, which number makes a colour darker?
The third, the lightness. Smaller is darker.
:::
::: ask Why does a gradient not work in background-color?
It counts as an image. Take `background` or `background-image`.
:::
::: ask Interview: cover or contain?
`cover` fills the area and cuts something off, for hero pictures. `contain` shows everything and may leave gaps, for logos.
:::
::: try Build a hero with your own photo and white text, and take the gradient away for a moment.
Read the text with the picture at its brightest place. Then put it back.
:::

::: remember
HEX for copying, HSL for thinking. Alpha instead of opacity. Text on a photo needs a dark layer.
:::
