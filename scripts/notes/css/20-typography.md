# Typography
part: Stage 4: Design taste
> Most of a page is text. Fonts, sizes, line height and line length: small changes that people feel at once.
---
## The voice of a page
Read these two aloud, and listen to your voice:

```live
<p class="a">You are invited to our wedding</p>
<p class="b">You are invited to our wedding</p>
%%
p { font-size: 1.5rem; margin: 0 0 8px; }
.a { font-family: Impact, "Arial Black", sans-serif; text-transform: uppercase; }
.b { font-family: Georgia, "Times New Roman", serif; font-style: italic; }
```

The same words, and two completely different families. A font is a tone of voice. You don't *read* it, you *hear* it.

And because nearly everything on a page is text, whoever can set text can design. It's the quickest way to look professional: no pictures, no effects, only letters.

## Which family?
| Kind | Looks like | Feels like | For |
|---|---|---|---|
| **Sans-serif** | No little feet | Clear, modern | Interfaces, apps |
| **Serif** | Little feet on the letters | Calm, trustworthy, like a book | Long reading, headlines with dignity |
| **Monospace** | Every letter equally wide | Machine, exact | Code, sometimes numbers |
| **Display** | Loud, special | A party | One headline, never a paragraph |

You always give a list, and the browser takes the first one it has:

```css
body { font-family: "Inter", system-ui, sans-serif; }
```

`system-ui` is the font of the device itself. It costs nothing, loads at once, and looks at home. For an app that's an excellent choice and not a lazy one.

## Bringing your own font
```css
@font-face {
  font-family: "Inter";
  src: url("/fonts/inter.woff2") format("woff2");
  font-weight: 100 900;      /* a variable font: all weights in one file */
  font-display: swap;        /* show the text at once, change the font later */
}
```

- `woff2` is the only format you need.
- A **variable font** has a slider instead of single weights. You may write `font-weight: 550`. Some have more sliders, which you reach with `font-variation-settings`.
- For Hindi you need a font that has Devanagari letters, such as *Noto Sans Devanagari*, *Mukta* or *Poppins*.

One family is enough, two at most. If there are two, they should be clearly *different*: a serif for headlines, a quiet sans for text. Two similar sans fonts look like a slip of the hand. You know that already: different or the same, never almost.

## The size ladder
As with spacing: few steps, clear distances.

```live
<p class="d">Display 48</p><p class="h1">Heading 32</p><p class="h2">Heading 24</p><p class="h3">Heading 20</p><p class="t">Text 16, for everything you really read.</p><p class="s">Small 14, for hints and dates.</p>
%%
p { margin: 0 0 8px; }
.d { font-size: 3rem; font-weight: 700; line-height: 1; letter-spacing: -0.03em; }
.h1 { font-size: 2rem; font-weight: 700; line-height: 1.15; letter-spacing: -0.02em; }
.h2 { font-size: 1.5rem; font-weight: 600; line-height: 1.2; }
.h3 { font-size: 1.25rem; font-weight: 600; }
.s { font-size: 0.875rem; color: #5b6b73; }
```

Four sizes on one page are plenty. Before you take a fifth, ask whether weight or colour could do the job.

Two weights are enough as well: 400 for reading, 600 or 700 for looking. Thin letters below 300 are pretty on posters and unreadable on a cheap phone.

## Line height: the air between the lines
```live
<p class="a">When you read, your eye runs to the end of the line, jumps back, and has to find the beginning of the next one. If the lines are too close, it lands in the wrong one.</p>
<p class="b">When you read, your eye runs to the end of the line, jumps back, and has to find the beginning of the next one. If the lines are too close, it lands in the wrong one.</p>
%%
p { max-width: 44ch; margin: 0 0 20px; }
.a { line-height: 1.05; }
.b { line-height: 1.6; }
```

- Text to read: **1.5 to 1.7**.
- Large headlines: **1.0 to 1.2**. The larger the letters, the less they need.
- Always without a unit. `1.5` is calculated anew for each element. `1.5em` is inherited as a fixed number, and large headings then overlap.

## Line length: the most forgotten rule
::: class
Read a newspaper: short columns. Read a notice that runs across the whole wall: at the end of the line you've lost the beginning, and you step back like a cow in front of a new gate.
:::

A line that reads well has **45 to 75 letters**. In CSS that's one line:

```css
p { max-width: 65ch; }
```

If I could give a beginner only one single design tip for a text page, it would be this one. Try it on any plain page: it becomes twice as beautiful.

## Letter spacing: up close, far apart
```live
<h2 class="a">Learn to build</h2><h2 class="b">Learn to build</h2>
<p class="c">New batch</p><p class="d">New batch</p>
%%
h2 { font-size: 2.4rem; margin: 0 0 6px; line-height: 1.1; }
.b { letter-spacing: -0.03em; }
p { text-transform: uppercase; font-size: 0.8rem; font-weight: 700; color: #006666; margin: 10px 0 0; }
.d { letter-spacing: 0.08em; }
```

Large letters need a little less, small CAPITALS a little more. Normal text: leave it alone. The maker of the font spent years on it.

And don't put a little line in capitals above *every* section, and don't set whole sentences in capitals. We recognise words by their shape, and capitals are all the same brick.

Three words you'll hear: **leading** is the line height, **tracking** is the letter spacing of a whole text, **kerning** is the distance between two particular letters, such as A and V.

## The last polish
```live
<h3>Twelve weeks that change how you think about computers</h3>
<table><tr><td>January</td><td>₹11,500</td></tr><tr><td>February</td><td>₹9,111</td></tr></table>
%%
h3 { text-wrap: balance; font-size: 1.6rem; line-height: 1.15; max-width: 22em; margin: 0 0 12px; }
td { padding: 4px 16px 4px 0; }
td:last-child { font-variant-numeric: tabular-nums; text-align: right; }
```

| Line | What it does |
|---|---|
| `text-wrap: balance` | Headlines in lines of similar length, no lonely word at the end |
| `text-wrap: pretty` | The same idea for paragraphs: no single last word |
| `font-variant-numeric: tabular-nums` | Digits stand exactly below each other. For prices and clocks |
| `hyphens: auto` | Divides long words. Needs `lang` in the HTML |

Avoid `text-align: justify` on the web. The browser tears holes between the words, and rivers run through your text.

::: mistake
Grey text in 13px, because it looks "finer" on your monitor. Your reader is 55 and sits in a moving bus. 16 is the normal size for text to be read, and nothing that matters goes below 14.
:::

### A "stupid" question: which font is the best?
The one nobody notices. If somebody says "nice font", it was the wrong one for a paragraph. If somebody says "I read it to the end", it was the right one.

## Check yourself
::: ask How long should a line be?
45 to 75 letters. `max-width: 65ch`.
:::
::: ask What line height for text, and what for a large headline?
About 1.6 for text, about 1.1 for the headline.
:::
::: ask Why line-height without a unit?
So that every element calculates it from its own font size. With a unit, children inherit a fixed length.
:::
::: ask Interview: how do you load a web font without the text being invisible?
`font-display: swap`, only `woff2`, only the weights I need or one variable font, `preload` for the most important one, and a fallback that is similar in width.
:::
::: try Take a long article of yours and change only four lines: 65ch, line height 1.6, text colour a very dark grey, more room above the headings.
Four lines. Show it to somebody without telling them what you did, and ask which one looks more expensive.
:::

::: remember
One family, four sizes, two weights. 65 letters per line. Text with air, headlines tight.
:::
