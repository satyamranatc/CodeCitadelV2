# Design Systems
part: Stage 5: Professional CSS
> From forty single decisions to one language that a whole team speaks.
---
## The uniform nobody planned
Walk through a grown website: eleven kinds of blue, six button heights, four words for "Save". Nobody wanted that. Each person decided sensibly on their day. Nobody had written it down.

A **design system** is written-down taste. Then not everybody has to be a good designer every day. It's enough that somebody was, once, and that the others can find it.

@art nest
{"layers":[["Patterns","Login page, empty state, checkout"],["Components","Button, field, card, dialog"],["Tokens","Colours, sizes, gaps, corners, shadows"],["Principles","What do we stand for?"]]}
Every layer is made only of the one inside it.
@end

## 1. Principles: one sentence that hurts
"Clean, modern and user-friendly" isn't a principle. Nobody wants the opposite. A real one *costs* you something:

- "One screen, one task." So we do without the second button.
- "Fast before beautiful." So no video on the start page.
- "Words before icons." So it's a bit longer.

If a sentence has never ended a discussion, delete it.

## 2. Tokens: the scales together
You've built all of these in the last chapters. Here they are on one sheet:

```css
:root {
  /* Colour, by job */
  --bg: #ffffff;  --surface: #f5f8f8;  --text: #172323;  --muted: #5b6b6b;  --border: #e1e9e9;
  --action: #006d6d;  --on-action: #ffffff;  --danger: #b3261e;  --success: #14632f;

  /* Type */
  --text-sm: 0.875rem; --text-md: 1rem; --text-lg: 1.25rem; --text-xl: 2rem;
  --text-2xl: clamp(2.25rem, 1.6rem + 3vw, 3.25rem);

  /* Space */
  --s1: 4px; --s2: 8px; --s3: 12px; --s4: 16px; --s5: 24px; --s6: 32px; --s7: 48px; --s8: 64px;

  /* Shape and movement */
  --r-sm: 8px; --r-md: 12px; --r-lg: 18px;
  --shadow-1: 0 1px 2px rgb(10 40 40 / 0.06), 0 8px 24px rgb(10 40 40 / 0.08);
  --fast: 150ms; --normal: 250ms; --out: cubic-bezier(0.2, 0.9, 0.2, 1);
}
```

Thirty decisions. With these you can build a whole product.

## 3. Components: a contract
```live
<div class="row"><button class="btn">Save</button><button class="btn" data-kind="quiet">Cancel</button><button class="btn" data-kind="danger">Delete</button><button class="btn" data-size="s">Small</button></div>
%%
:root { --action: #006d6d; --danger: #b3261e; --r: 12px; }
.row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.btn {
  --_c: var(--action); --_h: 46px;
  font: inherit; font-weight: 600; min-height: var(--_h); padding-inline: calc(var(--_h) * 0.42); border-radius: var(--r);
  border: 1px solid var(--_c); background: var(--_c); color: white; cursor: pointer; transition: filter 0.15s;
}
.btn[data-kind="quiet"] { background: transparent; color: var(--_c); border-color: color-mix(in srgb, var(--_c) 35%, white); }
.btn[data-kind="danger"] { --_c: var(--danger); }
.btn[data-size="s"] { --_h: 36px; font-size: 0.875rem; }
.btn:hover { filter: brightness(0.92); }
.btn:focus-visible { outline: 3px solid color-mix(in srgb, var(--_c) 45%, white); outline-offset: 2px; }
```

Look how it's built: the *variants* only change values at the top. The rules below are written once. Every new kind is one line.

For each component, write down four things:

| | Button |
|---|---|
| **When** | To do something. For going somewhere, take a link |
| **Variants** | Solid, quiet, danger. Two sizes |
| **States** | Normal, hover, pressed, focus, off, busy |
| **Not** | Never two solid ones beside each other. Never more than three words |

The *Not* is the most valuable line. Taste is what you don't do.

## 4. Patterns
"How do we ask before deleting?" "What does an empty list look like?" Decide it once, show it with a picture, done. The texts belong to it too: do we say *Save* or *Submit*? Do we say *you*?

## How do you begin?
Not with a big plan. With an inventory:

1. Take screenshots of all buttons in your project. Put them side by side.
2. Laugh. Then choose one.
3. Replace all the others with it.
4. Next month the fields.

After half a year you have a system, and nobody had to stop working for it.

::: class
A language wasn't invented by a committee and then spoken. People spoke, and somebody wrote down what worked. A design system grows in the same way.
:::

::: mistake
Building a system for a product that doesn't exist yet. You'll invent forty components and need nine, and those nine differently. First three real screens, then the system.
:::

### A "stupid" question: isn't it easier to take a finished one?
Often, yes. Material, shadcn/ui, Radix: they've solved keyboard and screen readers, and that's hard. Take their *behaviour*, and give them your *tokens*. But without the last nine chapters, you'd only have a stranger's taste in your house.

## Check yourself
::: ask What are the four layers of a design system?
Principles, tokens, components, patterns.
:::
::: ask How do you recognise a real principle?
The opposite would make sense too, and it has already ended a discussion.
:::
::: ask Why should variants only change values, not rules?
Then the logic is written once, and a new variant is one line.
:::
::: ask Interview: what is a design system, and when is it worth it?
Shared decisions about look and behaviour, as tokens, components and rules. It's worth it as soon as several people or several pages need to look alike. I'd let it grow from real screens.
:::
::: try Do the inventory: photograph all the buttons of an app you use every day.
Banking apps are a good place to look. Count the differences.
:::

::: remember
Written-down taste. Tokens, components, patterns. The most valuable line says what you *don't* do.
:::
