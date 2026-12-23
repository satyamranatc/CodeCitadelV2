# Responsive Components
part: Stage 3: Responsive design
> Menu, table, form, dashboard and hero that adapt by themselves, each built step by step.
---
## Stop thinking in phone, tablet, laptop
Somebody turns the phone. Somebody has two windows side by side. Somebody has large letters. "Tablet" isn't a size, it's a piece of furniture.

Ask every component one question: **what do you do when it gets tight?** There are only five good answers:

| Answer | Example |
|---|---|
| **Flow**: I wrap onto the next line | Tags, cards |
| **Stack**: we stand one below the other | Picture and text |
| **Shrink**: I show less, but the important thing | Icons without words |
| **Hide behind a button**: you can fetch me | Menu |
| **Scroll**: push me sideways | Wide table, row of tabs |

Read them once more. For the rest of this chapter we only choose among these five.

## 1. The menu: hide behind a button
```live sizes h=250
<header><b>Prime</b><button class="open" popovertarget="m">Menu</button><nav id="m" popover><a href="#c">Courses</a><a href="#f">Fees</a><a href="#k">Contact</a></nav></header>
%%
body { margin: 0; }
header { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid #dfe7e8; }
.open { font: inherit; min-height: 44px; padding: 0 16px; border: 1px solid #b9c8cc; border-radius: 10px; background: white; }
nav { border: 1px solid #dfe7e8; border-radius: 12px; padding: 8px; margin: 0; inset: 66px 12px auto auto; }
nav a { display: block; padding: 10px 20px; color: #172323; text-decoration: none; }
@media (min-width: 700px) {
  .open { display: none; }
  nav { display: flex; position: static; border: 0; padding: 0; }
}
```

On the phone it's a `popover`: opens, closes with Escape and with a tap beside it, no JavaScript. From 700 pixels, `display: flex` makes the same `nav` simply visible.

With only three links you don't need a button at all. Let them stand there. A hidden menu is used less than one you can see.

## 2. Cards: flow
```css
.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr)); gap: 16px; }
```

You know this one already. Done. The best responsive component is one line.

## 3. The form: stack
```live sizes
<form><label>First name<input></label><label>Last name<input></label><label class="all">Address<input></label><label>City<input></label><label>PIN code<input inputmode="numeric"></label><button class="all">Save</button></form>
%%
form { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr)); gap: 14px; }
.all { grid-column: 1 / -1; }
label { display: grid; gap: 4px; font-weight: 500; }
input { font: inherit; font-size: 1rem; padding: 12px; border: 1px solid #9fb0b6; border-radius: 10px; min-width: 0; }
button { font: inherit; padding: 14px; border: 0; border-radius: 10px; background: #006666; color: white; }
```

Labels *above* the fields, not beside them: that works at every width. And keep at least 16px in inputs. Below that, an iPhone zooms in as soon as you tap, and the whole page jumps.

## 4. The table: scroll or become cards
Few columns? Then on a phone each row can become a small card:

```live sizes
<table><thead><tr><th>Name</th><th>Course</th><th>Fees</th></tr></thead><tbody>
<tr><td data-l="Name">Asha</td><td data-l="Course">Python</td><td data-l="Fees">₹1,500</td></tr>
<tr><td data-l="Name">Ravi</td><td data-l="Course">Web</td><td data-l="Fees">₹1,200</td></tr></tbody></table>
%%
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: 10px; border-bottom: 1px solid #dfe7e8; }
@media (max-width: 599px) {
  thead { position: absolute; clip-path: inset(50%); }
  tr { display: block; border: 1px solid #dfe7e8; border-radius: 12px; margin-bottom: 10px; }
  td { display: flex; justify-content: space-between; }
  td:last-child { border: 0; }
  td::before { content: attr(data-l); color: #5b6b73; }
}
```

`attr(data-l)` fetches the name of the column out of the HTML. Beautiful, but with a price: `display: block` makes some screen readers forget that it's a table. When people *compare* rows, let it scroll instead: `overflow-x: auto` on a box around it.

## 5. The hero: stack and flow
```live sizes
<section><div><h1>Build things people use</h1><p>Twelve weeks, two real projects, one teacher who answers.</p><a>Come to a free class</a></div><img src="/design/photo-3.svg" alt=""></section>
%%
section { display: grid; gap: 24px; align-items: center; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); }
h1 { margin: 0; font-size: clamp(2rem, 1.4rem + 3vw, 3.25rem); line-height: 1.1; text-wrap: balance; }
p { color: #45565c; max-width: 40ch; }
a { display: inline-block; background: #006666; color: white; padding: 14px 24px; border-radius: 12px; }
img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 20px; }
```

Not a single media query. Water.

## 6. The dashboard: everything together
```live sizes
<div class="app"><nav><b>P</b><a>Home</a><a>Students</a><a>Fees</a></nav><main><div class="nums"><i><b>124</b>Students</i><i><b>₹1.8 L</b>This month</i><i><b>9</b>Batches</i><i><b>6</b>Unpaid</i></div><div class="big">Admissions by month</div><div class="big">Today</div></main></div>
%%
body { margin: 0; background: #f3f6f6; }
.app { display: flex; flex-direction: column-reverse; }
nav { display: flex; justify-content: space-around; background: white; padding: 12px; border-top: 1px solid #dfe7e8; }
nav b { display: none; }
main { padding: 14px; display: grid; gap: 12px; }
.nums { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 12px; }
i, .big { background: white; border-radius: 14px; padding: 14px; font-style: normal; color: #5b6b73; }
i b { display: block; font-size: 1.4rem; color: #172323; }
.big { min-height: 80px; }
@media (min-width: 700px) {
  .app { display: grid; grid-template-columns: 150px 1fr; min-height: 380px; }
  nav { flex-direction: column; justify-content: start; gap: 18px; border: 0; padding: 20px; }
  nav b { display: block; }
  main { grid-template-columns: 2fr 1fr; align-content: start; }
  .nums { grid-column: 1 / -1; }
}
```

On the phone the menu lies at the bottom, by the thumb. On the laptop it stands on the left. In between lives nothing but the five answers. Bas yahi hai.

::: mistake
Hiding things on the phone because there's "no room". If it's important, phone people need it too. If it isn't, why is it on the big page?
:::

### A "stupid" question: how do I know it's really finished?
Pull the window from 320 to 1600 pixels, slowly. Nothing overlaps, nothing sticks out, no line has more than 80 letters, and everything can be tapped with a thumb. Then it's finished.

## Check yourself
::: ask Name the five answers to "it's getting tight".
Flow, stack, shrink, hide behind a button, scroll.
:::
::: ask Why at least 16px in input fields?
Otherwise the iPhone zooms in when you tap them.
:::
::: ask When should a table scroll instead of becoming cards?
When people compare rows with each other, or when it has many columns.
:::
::: ask Interview: how do you build a component that works everywhere?
I ask what should happen when it gets tight, use sizes with limits such as `minmax` and `clamp`, let things wrap, and use a container query where the arrangement really has to change.
:::
::: try Take the hero, and put it into a column that's only 300 pixels wide.
Does it still work? If yes, you've built a component and not a page.
:::

::: remember
Not three devices but one question: what do you do when it gets tight? Flow, stack, shrink, hide, scroll.
:::
