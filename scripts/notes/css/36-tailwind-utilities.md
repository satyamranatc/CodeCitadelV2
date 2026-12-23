# Tailwind: The Words
part: Stage 6: Tailwind CSS
> Spacing, type, colour, flexbox, grid and position: the vocabulary, always beside the CSS you know.
---
## Learning a language with a friend
You don't learn a language from a dictionary. You learn it by sitting with somebody and asking: "What do you call *this*?" You already know the thing, you only need the word.

So in this chapter there's nothing new. It's all old friends with short names.

## Numbers: times four
One step is **0.25rem**, so 4 pixels. `p-4` is 16, `p-6` is 24:

| Class | CSS | |
|---|---|---|
| `p-4` | `padding: 1rem` | All sides |
| `px-4`, `py-2` | left and right, top and bottom | |
| `pt-4` `pr-4` `pb-4` `pl-4` | one side | |
| `m-4`, `mx-auto` | `margin`, centred | |
| `-mt-4` | negative | |
| `gap-4` | `gap: 1rem` | Between children |
| `space-y-4` | margin between children | When there's no flex or grid |
| `w-full`, `w-1/2`, `w-64` | 100%, 50%, 16rem | |
| `size-12` | width and height together | |
| `max-w-prose` | `max-width: 65ch` | You know why |
| `min-h-dvh` | `min-height: 100dvh` | |

Do you recognise it? It's the spacing scale from chapter 19. Somebody has already done it for you.

## Type
```live tw
<p class="text-sm font-medium text-teal-700">Evening batch</p>
<h2 class="mt-1 text-3xl font-bold tracking-tight text-balance">Learn to code after work</h2>
<p class="mt-3 max-w-prose text-base leading-relaxed text-gray-600">Eight people, one teacher who answers, and two real projects.</p>
```

| Class | CSS |
|---|---|
| `text-sm` `text-base` `text-xl` `text-3xl` | Font size *and* a fitting line height |
| `font-medium` `font-semibold` `font-bold` | 500, 600, 700 |
| `leading-tight`, `leading-relaxed` | Line height 1.25, 1.625 |
| `tracking-tight` | Letter spacing -0.025em |
| `text-center`, `uppercase`, `truncate` | Centred, capitals, three dots at the end |
| `tabular-nums` | Digits equally wide |

## Colour, line, corner, shadow
```live tw
<div class="flex flex-wrap gap-3">
  <span class="rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-800">Paid</span>
  <span class="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-800">Waiting</span>
  <span class="rounded-full bg-red-100 px-3 py-1 text-sm font-semibold text-red-800">Overdue</span>
</div>
<div class="mt-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">A calm card</div>
<div class="mt-4 rounded-2xl bg-linear-to-br from-teal-700 to-teal-900 p-5 text-white">A quiet gradient</div>
```

Every hue has steps from `50`, almost white, to `950`, almost black. A pale ground with a dark letter of the same hue: `bg-green-100 text-green-800`. That's exactly the badge from chapter 22.

Half see-through: `bg-black/50`. The number after the slash is the alpha.

## Flexbox
```live tw
<nav class="flex items-center gap-4 rounded-xl border border-gray-200 px-4 py-3">
  <b>Prime</b>
  <a class="text-gray-600">Courses</a>
  <a class="text-gray-600">Fees</a>
  <button class="ml-auto rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white">Log in</button>
</nav>
```

| CSS | Tailwind |
|---|---|
| `display: flex` | `flex` |
| `flex-direction: column` | `flex-col` |
| `justify-content: space-between` | `justify-between` |
| `align-items: center` | `items-center` |
| `flex-wrap: wrap` | `flex-wrap` |
| `flex: 1` | `flex-1` |
| `flex-shrink: 0` | `shrink-0` |
| `min-width: 0` | `min-w-0` |
| `margin-left: auto` | `ml-auto` |

## Grid
```live tw
<div class="grid grid-cols-3 gap-3 text-center">
  <div class="col-span-2 rounded-xl bg-teal-700 p-6 text-white">col-span-2</div>
  <div class="row-span-2 rounded-xl bg-amber-100 p-6">row-span-2</div>
  <div class="rounded-xl bg-teal-50 p-6">3</div>
  <div class="rounded-xl bg-teal-50 p-6">4</div>
</div>
```

`grid-cols-3` is `repeat(3, minmax(0, 1fr))`. And our favourite line?

`grid-cols-[repeat(auto-fill,minmax(240px,1fr))]`

In square brackets you may write any value. Spaces become underscores or are left out. This is the emergency exit, called an **arbitrary value**: `top-[117px]`, `bg-[#008080]`. If you use the same one a third time, it belongs in your theme.

## Position
```live tw
<div class="relative w-60 overflow-hidden rounded-2xl border border-gray-200">
  <img src="/design/photo-4.svg" alt="" class="aspect-video w-full object-cover">
  <span class="absolute top-3 left-3 rounded-full bg-white px-3 py-1 text-sm font-semibold">New</span>
  <p class="p-4 font-semibold">CSS from zero</p>
</div>
```

`relative`, `absolute`, `fixed`, `sticky`, `top-0`, `inset-0`, `z-10`. The mother raises her hand, the child sits at the corner. Only shorter.

## Put it in a good order
A long row of classes is easier to read if it's always in the same order: **place, box, type, colour, state**. Nobody does that by hand. The official Prettier plugin `prettier-plugin-tailwindcss` sorts them whenever you save.

::: mistake
`p-4 p-6` on the same element, and hoping that the last one wins. The order in the HTML doesn't count. The order in the finished CSS does. In React projects there's a small helper, `tailwind-merge`, that removes the loser.
:::

::: class
A stenographer writes three times as fast as you. But she has to understand the sentence first. If she doesn't, there's only nonsense on the paper, and it got there very quickly.
:::

### A "stupid" question: do I have to know all these names?
About sixty come up every day, and after two weeks they're in your fingers. For the rest there's the search field on tailwindcss.com. Everybody uses it, always.

## Check yourself
::: ask How many pixels is p-5?
20. Five times four.
:::
::: ask Translate: display: flex; flex-direction: column; gap: 8px; padding: 12px 20px.
`flex flex-col gap-2 px-5 py-3`.
:::
::: ask Translate back: grid grid-cols-2 gap-6 rounded-xl bg-white/80.
`display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; border-radius: 12px; background: rgb(255 255 255 / 0.8)`.
:::
::: ask Interview: what are arbitrary values, and when do you avoid them?
Any value in square brackets, such as `w-[37rem]`. Fine for a real exception. If it comes back, I make a token of it, otherwise the scale loses its purpose.
:::
::: try Write ten CSS rules on cards, and on the back the Tailwind words. Test yourself on the bus, in both directions.
The way back, from Tailwind to CSS, is the more important one.
:::

::: remember
Times four. Old friends with short names. Square brackets are the emergency exit, not the door.
:::
