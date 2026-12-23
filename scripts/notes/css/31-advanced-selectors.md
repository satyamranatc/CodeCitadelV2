# Advanced Selectors
part: Stage 5: Professional CSS
> Elements that aren't in the HTML, and selectors that are combined like sentences.
---
## Writing on the wrapper, not in the letter
A present has a ribbon and a small card with your name. They aren't part of the present, they're on the *wrapping*. If somebody makes a list of the presents, the ribbon isn't on it.

CSS can put such ribbons on. Two of them on every element: one before the content, one after it.

```live
<h4 class="t">Our teachers</h4><ul><li>Meera</li><li>Imran</li></ul><a class="out" href="#x">Read more</a>
%%
.t::before { content: ""; display: inline-block; width: 10px; height: 10px; border-radius: 3px; background: #006d6d; margin-right: 10px; }
ul { list-style: none; padding: 0; }
li::before { content: "\2713"; color: #006d6d; font-weight: 700; margin-right: 8px; }
.out::after { content: "\2192"; margin-left: 6px; }
```

They're called **pseudo-elements**, and they have two colons. A pseudo-*class* with one colon is a *state*. A pseudo-*element* with two is a *part*.

Without `content` they don't exist, not even an empty one. And they don't work on `img` or `input`, because those have no inside.

| Pseudo-element | The part |
|---|---|
| `::before`, `::after` | Before and after the content |
| `::first-line`, `::first-letter` | First line, first letter |
| `::placeholder` | The example text in a field |
| `::marker` | Bullet or number of a list |
| `::selection` | What's marked with the mouse |
| `::backdrop` | The curtain behind a dialog |

::: mistake
Putting important words into `content`: "Only 3 left!" You can't mark it, translation often skips it, and it's missing from the HTML. Decoration yes, information no.
:::

## Four things people build with it
### The whole card is a link
```live
<article><h4><a href="#c">CSS from zero</a></h4><p>Click anywhere on this card.</p></article>
%%
article { position: relative; border: 1px solid #dfe7e8; border-radius: 14px; padding: 18px; }
article:hover { border-color: #006d6d; }
h4, p { margin: 0; } p { color: #5b6b6b; } a { color: inherit; text-decoration: none; }
a::after { content: ""; position: absolute; inset: 0; border-radius: 14px; }
a:focus-visible { outline: none; } a:focus-visible::after { outline: 3px solid #7fc4c4; }
```

An invisible sheet over the card belongs to the link. In the HTML there's still one clean link with good words.

### Numbers by themselves
```live
<ol><li>Look</li><li>Compare</li><li>Rebuild</li></ol>
%%
ol { counter-reset: step; list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
li { counter-increment: step; display: flex; align-items: center; gap: 12px; }
li::before { content: counter(step); width: 32px; height: 32px; display: grid; place-items: center; border-radius: 50%; background: #e3f1f1; color: #005555; font-weight: 700; }
```

### A larger thumb area
`::after` with `position: absolute; inset: -12px` around a small icon. It looks small and can be hit easily.

### A quiet dividing line
`li + li::before { content: "/"; }` puts the stroke only *between* them.

## Composition: read selectors aloud
A long selector is a sentence. Read it from right to left:

@art lines
{"title":".form:has(:user-invalid) button[type=\"submit\"]:not(:focus-visible)","rows":[["button[type=\"submit\"]","The send button"],[":not(:focus-visible)","that isn't focused by the keyboard right now"],[".form","inside a form"],[":has(:user-invalid)","in which something is wrong"]]}
"The unfocused send button in a form with a mistake." If you can't read it aloud, it's too long.
@end

More sentences that are useful:

| Selector | Read aloud |
|---|---|
| `p:empty` | A paragraph without anything in it |
| `a:not([class])` | Links nobody has dressed |
| `img:not([alt])` | Pictures without a description. Give them a red border while developing! |
| `li:nth-child(1 of .open)` | The first open one |
| `.grid:has(> :nth-child(4))` | A grid with at least four children |
| `tr:has(td:hover) td` | All cells of the row under the mouse |

The fifth is called a **quantity query**. The layout asks: how many are we?

```live
<div class="g"><i>1</i><i>2</i><i>3</i></div><div class="g"><i>1</i><i>2</i><i>3</i><i>4</i></div>
%%
.g { display: grid; gap: 8px; grid-template-columns: repeat(3, 1fr); margin-bottom: 14px; }
.g:has(> :nth-child(4)) { grid-template-columns: repeat(2, 1fr); }
i { background: #e3f1f1; border-radius: 10px; padding: 14px; text-align: center; font-style: normal; }
```

Three stand beside each other. Four stand two by two. Nobody stands alone in the second row.

::: class
A clever teacher doesn't say "you, you and you". She says: "Everyone who has finished and hasn't handed it in yet." One sentence, and it's still right tomorrow when other children are sitting there.
:::

### A "stupid" question: one colon or two?
One for "when", two for "where". `:hover` is *when* the mouse is there. `::before` is the *place* before the content. Old code writes `:before`, and that still works.

## Check yourself
::: ask Why does your ::before not appear?
`content` is missing. Even an empty one is needed: `content: ""`.
:::
::: ask How do you make a whole card clickable without putting everything into the link?
Card `relative`, and on the link an `::after` with `position: absolute; inset: 0`.
:::
::: ask What does li + li choose?
Every `li` that has another one right before it. So all but the first.
:::
::: ask Interview: pseudo-class or pseudo-element?
A pseudo-class is a state or place of a real element, such as `:hover` or `:first-child`. A pseudo-element is a part that isn't in the HTML itself, such as `::before` or `::first-line`.
:::
::: try Write a "debug.css" that marks mistakes: pictures without alt, empty links, buttons without type.
Red, dashed, with the reason as `::after` on the parent. Load it only while you're developing. It's a colleague who never gets tired.
:::

::: remember
One colon: when. Two: where. No `content`, no ribbon. And a good selector can be read aloud.
:::
