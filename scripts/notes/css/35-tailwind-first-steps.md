# Tailwind: The Idea
part: Stage 6: Tailwind CSS
> Why millions write classes like flex and p-6 in the HTML, how to install it, and how to read it.
---
## Cooking with prepared spices
At the beginning you grind every spice yourself. You learn what jeera does and what haldi does. Then one day you have to cook for two hundred. Now you're glad about the box with the small compartments: everything ground, everything the same, always at hand.

Tailwind is that box. But if you've never learnt what jeera tastes like, the box doesn't help you. That's why this stage comes *after* the other five.

## The same card, twice
```live
<div class="card"><img src="/design/face-2.svg" alt=""><div><h4>Meera Nair</h4><p>Teaches React</p></div></div>
%%
.card { display: flex; align-items: center; gap: 16px; padding: 24px; border-radius: 12px; border: 1px solid #e5e7eb; }
.card img { width: 48px; height: 48px; border-radius: 9999px; }
.card h4 { margin: 0; font-weight: 600; }
.card p { margin: 0; color: #6b7280; }
```

```live tw
<div class="flex items-center gap-4 rounded-xl border border-gray-200 p-6">
  <img src="/design/face-2.svg" alt="" class="size-12 rounded-full">
  <div>
    <h4 class="font-semibold">Meera Nair</h4>
    <p class="text-gray-500">Teaches React</p>
  </div>
</div>
```

The same picture. In the first one you invented a name, `card`, and wrote rules elsewhere. In the second, each class *is* one rule. This is called **utility-first**.

@art tokens
{"unit":"class","lines":[{"name":"In Tailwind","items":[["flex","display: flex"],["items-center","align-items: center"],["gap-4","gap: 16px"],["p-6","padding: 24px"],["rounded-xl","border-radius: 12px"]]}]}
Five words that you already understand, because you know the right-hand side.
@end

## What do you gain, what do you pay?
| You gain | You pay |
|---|---|
| No names to invent | Long lines in the HTML |
| No jumping between two files | You have to learn the short words |
| Nothing breaks somewhere else | Without components you copy a lot |
| Only fixed steps: consistency by itself | It needs a build step |
| The CSS file stays small, however large the page is | |

The first look is: "But that's inline style!" No. Inline styles know no hover, no media query and no scale. Here, `p-6` comes from a system, and `p-[23px]` looks strange at once. That's intended.

## Installing it
With Vite:

```bash
npm create vite@latest my-site
cd my-site
npm install tailwindcss @tailwindcss/vite
```

```js
// vite.config.js
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({ plugins: [tailwindcss()] });
```

```css
/* src/style.css */
@import "tailwindcss";
```

That's all. Since version 4 there's no `tailwind.config.js` any more, unless you want one. If a tutorial begins with `npx tailwindcss init`, it's from the old days.

Next.js asks you during setup whether you want Tailwind. Say yes. Only for looking around, without installing anything, there's play.tailwindcss.com.

And install the extension **Tailwind CSS IntelliSense** in VS Code: it completes the names and shows the real CSS when the mouse is on a class. It's the best teacher.

## How does it know what I need?
Tailwind reads your files as *text*, collects everything that looks like a class, and writes CSS for exactly that. So this doesn't work:

```js
// Wrong: this word is nowhere in the text
<p className={`text-${color}-600`}>

// Right: complete words
const COLORS = { ok: "text-green-600", bad: "text-red-600" };
<p className={COLORS[state]}>
```

::: mistake
Putting class names together out of pieces. It works on Monday, because the class happens to be used somewhere else, and on Thursday the colour is gone. Always whole words.
:::

## Preflight: the clean table
Tailwind first takes away all browser defaults. Headings are as small as text, lists have no dots, buttons look naked:

```live tw
<h1>I'm an h1</h1>
<h1 class="text-3xl font-bold tracking-tight">I'm an h1, dressed</h1>
<ul class="mt-3 list-disc pl-5"><li>With dots again</li></ul>
```

Many are frightened by this on the first day: "Tailwind has broken my headings!" It has only cleared the table, so that nothing is there that you didn't put there. And remember: choose `h1` for its meaning, `text-3xl` for its look. Now they're finally separated.

### A "stupid" question: do I still need to know CSS?
Look at `items-center`. Which axis is that? If you've read chapter 12, you know. If not, you try ten classes until it fits. Tailwind shortens the writing, not the thinking.

## Check yourself
::: ask What does utility-first mean?
Many small classes with one job each, put together in the HTML, instead of one class with your own name.
:::
::: ask Why doesn't bg-${color}-500 work?
Tailwind searches the files for complete words. The finished name is nowhere in the text.
:::
::: ask What is Preflight?
The reset that Tailwind puts first. It removes the browser's margins, sizes and list dots.
:::
::: ask Interview: Tailwind or plain CSS?
Plain CSS gives everything and needs naming and discipline. Tailwind is quick, consistent, and keeps styles beside the markup, especially good with components. I can do both, and I go with the team.
:::
::: try Take your profile card from the flexbox chapter and write it with Tailwind. Say the CSS aloud for each class.
If you can't say it, look at it with IntelliSense, and write the pair down.
:::

::: remember
First the taste, then the box of spices. One class, one rule. Always whole words.
:::
