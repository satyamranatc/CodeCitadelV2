# Quality for Every Eye
part: Stage 4: Design taste
> Contrast, focus, touch and dark mode: beautiful is only what also works for your grandmother in the sun.
---
## The kitchen of a friend
A friend shows you a new kitchen. White, no handles, everything hidden. Beautiful. Then you want to make tea and can't find a single drawer. After five minutes you're standing there with an empty cup.

Design isn't how it looks. It's whether you get your tea. This chapter is the test your beautiful page has to pass.

## 1. Can everyone read it?
```live
<p class="a">Fees until 5 January</p><p class="b">Fees until 5 January</p><p class="c">Fees until 5 January</p>
%%
p { margin: 0 0 6px; font-size: 1.05rem; }
.a { color: #b8c4c6; } .b { color: #7d9095; } .c { color: #51646a; }
```

Contrast with white: 1.8, then 3.3, then 6.2. The first is what "elegant" often means. Only the last one passes the 4.5. Take your phone outside at noon and look again: the first line isn't there any more.

## 2. Can everyone find where they are?
```live
<a class="x" href="#1">No ring</a> <a class="y" href="#2">A good ring</a>
%%
a { display: inline-block; padding: 12px 18px; border-radius: 10px; border: 1px solid #c3d0d3; color: #172323; margin-right: 10px; }
.x { outline: none; }
.y:focus-visible { outline: 3px solid #006d6d; outline-offset: 3px; }
```

Click beside them, and press Tab twice. On the first you're lost. A good ring is at least 2 pixels thick, stands a little off, and has a contrast of 3 to 1. Design it like everything else, then nobody wants to remove it.

## 3. Can a thumb hit it?
A fingertip is about 10 mm wide. On the screen that's **44 to 48 pixels**. The icon may be 20, but the area around it must be larger:

```live
<button class="a" aria-label="Close">&times;</button> <button class="b" aria-label="Close">&times;</button>
%%
button { border: 0; background: #e3f1f1; font-size: 1.25rem; line-height: 1; cursor: pointer; margin-right: 16px; vertical-align: middle; }
.a { padding: 0; width: 20px; height: 20px; }
.b { width: 44px; height: 44px; border-radius: 12px; }
```

And 8 pixels between two of them. Most angry taps don't come from fat fingers but from tight designers.

## 4. Does it work without colour?
```live
<p><i class="r"></i> Batch A <i class="g"></i> Batch B</p>
<p class="good"><b class="r2">Full</b> Batch A <b class="g2">4 seats</b> Batch B</p>
%%
i { display: inline-block; width: 14px; height: 14px; border-radius: 50%; margin-left: 10px; }
.r { background: #c62828; } .g { background: #2e7d32; }
b { font-size: 0.8125rem; padding: 3px 10px; border-radius: 99px; margin-left: 10px; }
.r2 { background: #fbe3e1; color: #9b1c14; } .g2 { background: #dcf3e4; color: #14632f; }
```

About one man in twelve sees red and green as nearly the same. In the first row he has two brown dots. In Chrome: F12, *Rendering*, *Emulate vision deficiencies*. Look at your page through his eyes for one minute.

## 5. Dark mode is not black
```live
<div class="a"><h4>Pure black</h4><p>White letters glow and swim.</p><b>Join</b></div><div class="b"><h4>Deep grey</h4><p>Soft, and still easy to read.</p><b>Join</b></div>
%%
body { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
div { padding: 18px; border-radius: 16px; } h4, p { margin: 0 0 10px; }
b { display: inline-block; padding: 8px 16px; border-radius: 9px; }
.a { background: #000; color: #fff; } .a b { background: #008080; }
.b { background: #162020; color: #e4eded; } .b p { color: #a3b5b5; } .b b { background: #5cc2c2; color: #0c1a1a; }
```

Five things that change when you switch off the light:

1. The ground is a very dark grey with a drop of your colour, not `#000`.
2. Text is slightly dimmed, not `#fff`.
3. Colours become *lighter* and less saturated. A dark teal drowns.
4. Shadows are invisible. What lies higher is *lighter* instead.
5. Photos may be a little dimmer.

```css
:root { color-scheme: light dark; --bg: #ffffff; --card: #f5f8f8; --text: #172323; --primary: #006d6d; }
@media (prefers-color-scheme: dark) {
  :root { --bg: #111a1a; --card: #1a2626; --text: #e4eded; --primary: #5cc2c2; }
}
```

Only the *variables* change. If you have to touch every component for dark mode, the names were wrong. `color-scheme` tells the browser to make scrollbars and fields dark too. Shorter still: `--bg: light-dark(#fff, #111a1a)`.

## 6. High contrast and large letters
Some people set `prefers-contrast: more`. Give them stronger borders. Windows even has a mode that replaces all your colours. Then backgrounds disappear, and a button that has only a background is only a word. A `border: 1px solid transparent` becomes visible there. Small trick, big help.

And zoom to 200 percent. Is anything cut off? Then a fixed height is hiding somewhere.

## The checklist
Before you say "done":

| | Question |
|---|---|
| Read | Contrast 4.5? Nothing under 14px? Lines under 75 letters? |
| Reach | All with Tab? Ring always visible? 44 pixels for thumbs? |
| Understand | Without colour too? Every icon with a word? Errors with a way out? |
| Bear | 320 pixels wide? 200 percent zoom? A very long name? No internet? |
| Feel | One star? Groups clear? The same things the same? Quiet enough? |

::: class
A cook tastes before he sends the plate out. Not because he doubts himself, but because he's a cook. This list is your spoon.
:::

::: mistake
Treating accessibility as something you "add at the end". At the end, the colours have been decided, the client has said yes, and now it doesn't pass. Contrast is chosen on the first day, together with the colour.
:::

### A "stupid" question: doesn't all this make pages ugly?
Look at the pages you admire: large text, strong contrast, a lot of room, clear buttons. That *is* accessibility. The pages with tiny grey letters are the ones you leave.

## Check yourself
::: ask How large should a tap area be?
About 44 pixels in both directions, with some distance to the next.
:::
::: ask Why not pure black in dark mode?
White letters on pure black seem to glow, and there's no way to show that something lies lower. Deep grey is calmer.
:::
::: ask How do you show depth in the dark, when shadows are invisible?
Higher surfaces are lighter.
:::
::: ask Interview: how do you build dark mode?
Colours as variables, named by role. A second set of values in `prefers-color-scheme: dark`, or under a class if people can choose. `color-scheme` for the browser's own parts, and contrast tested again.
:::
::: try Give your page to the oldest person in your family, with one task. Say nothing for five minutes.
It's the most painful and most useful five minutes of your year.
:::

::: remember
Do they get their tea? 4.5 to 1, a visible ring, 44 pixels, never colour alone. On the first day, not on the last.
:::
