# CSS Architecture
part: Stage 5: Professional CSS
> Names, files and habits that let five people work on one stylesheet for five years.
---
## The kitchen of five cooks
Cook alone, and it doesn't matter where the salt stands. Now imagine five cooks. One puts it on the shelf, one under the sink, one renames the box "white stuff". By Friday somebody has salted the kheer.

CSS has a problem that other languages don't: **every rule can reach the whole page.** You change `.title` on the course page, and on the payment page a heading jumps. Architecture only means: we agree where the salt stands.

## How stylesheets die
@art flow
{"items":[["Monday","`.title { font-size: 20px }`"],["In May","Somebody needs another one: `.sidebar .title`"],["In August","It doesn't win: `.page .sidebar .title`"],["In December","`!important`"],["In spring","Nobody dares to delete anything any more"]]}
Each step made sense on its day. That's why agreements are needed before the trouble starts.
@end

Two rules prevent most of it:

1. **One class, one job.** Selectors stay short: `.card-title`, not `.main .card h3`.
2. **A component dresses only itself.** It doesn't know its neighbours, and nobody from outside changes its insides.

## BEM: names with a surname
```live
<article class="card card--new"><h4 class="card__title">Python</h4><p class="card__text">Starts in January</p></article>
%%
.card { border: 1px solid #dfe7e8; border-radius: 14px; padding: 18px; }
.card__title { margin: 0 0 4px; }
.card__text { margin: 0; color: #5b6b6b; }
.card--new { border-color: #006d6d; background: #f1f8f8; }
```

| Part | Written | Meaning |
|---|---|---|
| **B**lock | `card` | A thing that stands alone |
| **E**lement | `card__title` | A part of it, never used alone |
| **M**odifier | `card--new` | A variant |

It looks ugly for two days. Then you notice: you can read in the HTML *what belongs to whom*, and no name collides any more. All selectors are one class strong, so nobody has to shout.

Not `card__header__title`. However deep the HTML is, there are only two levels: block and element.

## Let the machine do the naming
| Way | What it does | Good | Not so good |
|---|---|---|---|
| Plain CSS with BEM | You agree on names | Works everywhere | Discipline is needed |
| **CSS Modules** | `.title` becomes `.Card_title__x7a` | No collisions, normal CSS | One file per component |
| **Sass/SCSS** | A language that becomes CSS | Mixins, loops, many old projects | Needs a build step |
| **CSS-in-JS** | Styles inside JavaScript | Can react to data | Often work while the page runs |
| **Tailwind** | Finished small classes | Fast, no names at all | Long lines in the HTML |
| `@scope` | CSS itself draws a fence | No tools | Newer, so test it |

CSS Modules in React look like this:

```js
import styles from "./Card.module.css";

export function Card({ title }) {
  return <article className={styles.card}><h4 className={styles.title}>{title}</h4></article>;
}
```

And this is what you'll see in Sass projects. You needn't fear it, half of it is normal CSS by now:

```scss
$teal: #008080;
@mixin card($pad: 16px) { padding: $pad; border-radius: 14px; }

.course { @include card(24px); color: $teal; &:hover { color: darken($teal, 10%); } }
```

`$teal` is gone after building. `var(--teal)` still lives in the browser and can change there. That's the big difference.

## Files: from general to special
```text
styles/
  1-tokens.css       colours, gaps, sizes
  2-base.css         reset, body, headings, links
  3-layout.css       container, grid of the page
  components/
    button.css
    card.css
  9-helpers.css      .only-heard, .hidden
```

```css
@layer tokens, base, layout, components, helpers;
```

With this one line, the order is fixed for ever, even if somebody swaps the files.

::: class
Tidy cooks have one rule: whoever takes something out puts it back in the same place. It isn't about the *right* place. It's about the *same* place.
:::

::: mistake
Reusing too early. Two cards look alike today, so you make one component with nine switches. In March they grow apart, and you hate yourself. Copy it twice. At the third time you know what they really have in common.
:::

### A "stupid" question: which way is the best?
The one your team is already using. A mediocre agreement that everybody follows beats a brilliant one that only you know.

## Check yourself
::: ask What do the two underscores and the two hyphens mean in BEM?
`__` is a part of the block, `--` is a variant.
:::
::: ask How do CSS Modules prevent collisions?
When building, every class gets a unique name. So two files can both have `.title`.
:::
::: ask What can a CSS variable do that a Sass variable can't?
Change in the browser: per element, per media query, or through JavaScript.
:::
::: ask Interview: how do you organise CSS in a large project?
Tokens at the bottom, then base, layout, components, helpers, in layers. Short selectors with one class. Components that dress only themselves. And one naming rule for everyone.
:::
::: try Take an old stylesheet and search for the longest selector and the last !important. Turn both into one class.
Then check whether the page still looks the same. If it does, nobody had needed them.
:::

::: remember
One class, one job. A component dresses only itself. And the same place matters more than the right place.
:::
