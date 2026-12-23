# Components: Buttons, Fields, Cards
part: Stage 4: Design taste
> The small parts every page is made of, with all their states, and what makes them feel solid.
---
## Look at a door handle
A good handle tells you without words: push here, or pull. You don't think about it. On a bad door you pull, it doesn't open, and you feel stupid. But *you* aren't stupid. The door is.

Every component answers three questions in silence: **What am I? What happens when you touch me? Did it work?** We'll ask them again and again in this chapter.

## The button and its family
```live
<p><button class="b go">Save changes</button> <button class="b">Cancel</button> <button class="b ghost">Learn more</button> <button class="b no">Delete</button></p>
<p><button class="b go" disabled>Saving</button> <button class="b go hover">Hover</button> <button class="b go focus">Focus</button></p>
%%
.b { font: inherit; font-weight: 600; min-height: 44px; padding: 0 18px; border-radius: 10px; border: 1px solid #c3d0d3; background: white; color: #172323; cursor: pointer; margin: 0 4px 8px 0; transition: background-color 0.15s; }
.b:hover { background: #f0f5f5; }
.go { background: #006d6d; border-color: #006d6d; color: white; }
.go:hover, .hover { background: #005555; }
.ghost { border-color: transparent; color: #006d6d; }
.no { color: #b3261e; }
.b:focus-visible, .focus { outline: 3px solid #7fc4c4; outline-offset: 2px; }
.b:disabled { opacity: 0.55; cursor: not-allowed; }
```

| Kind | Volume | How many per screen |
|---|---|---|
| Primary, solid | Loud | One |
| Secondary, with a line | Normal | A few |
| Ghost, only words | Quiet | As many as needed |
| Danger | Careful | Only where something is lost |

A button has **six** states: normal, hover, pressed, focus, off, busy. Beginners build one of them. That's the difference you feel but can't name.

The words are half of the design. "Submit" says what the *computer* does. "Book my free class" says what *you* get. And in a dialog, never "Yes" and "No", but "Delete" and "Keep it".

## The field
```live
<div class="f"><label for="a">Full name</label><input id="a" value="Asha Verma"><small>As on your marksheet</small></div>
<div class="f bad"><label for="b">Email</label><input id="b" value="asha@gmail" aria-invalid="true" aria-describedby="bx"><small id="bx">Something is missing after the @, for example .com</small></div>
<div class="f"><label for="c">Student number</label><input id="c" value="TPS105" disabled><small>You can't change this one</small></div>
%%
body { display: grid; gap: 16px; max-width: 340px; }
label { display: block; font-weight: 600; margin-bottom: 6px; }
input { font: inherit; width: 100%; box-sizing: border-box; min-height: 46px; padding: 0 14px; border: 1px solid #8fa3a8; border-radius: 10px; background: white; color: inherit; }
input:focus-visible { outline: 3px solid #7fc4c4; outline-offset: 0; border-color: #006d6d; }
input:disabled { background: #eef3f3; color: #5b6b6b; border-color: #d5dfe0; }
small { display: block; margin-top: 6px; color: #5b6b6b; }
.bad input { border-color: #b3261e; } .bad small { color: #b3261e; }
```

- Button and field are equally high. Then they can stand beside each other.
- The border of a field is a bit darker than that of a card. It says "you may write here".
- The error stands in the same place as the hint. So nothing jumps.

## The card: who speaks first?
```live
<article class="x"><img src="/design/photo-4.svg" alt=""><div><h4>CSS from zero</h4><p>By Meera Nair</p><p>8 weeks</p><p>₹1,200</p><p>4.9 stars</p><b>Enrol</b></div></article>
<article class="y"><img src="/design/photo-4.svg" alt=""><div><small>8 weeks, evenings</small><h4>CSS from zero</h4><p>With Meera Nair, 4.9 stars</p><footer><strong>₹1,200</strong><b>Enrol</b></footer></div></article>
%%
body { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; align-items: start; }
article { border: 1px solid #dfe7e8; border-radius: 16px; overflow: hidden; }
img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; display: block; }
h4, p { margin: 0; }
.x div { padding: 10px; } .x b { display: block; background: #006d6d; color: white; text-align: center; padding: 6px; }
.y div { padding: 16px; } .y small, .y p { color: #5b6b6b; font-size: 0.875rem; }
.y h4 { font-size: 1.15rem; line-height: 1.2; margin: 2px 0 4px; }
footer { display: flex; justify-content: space-between; align-items: center; margin-top: 16px; }
.y b { background: #e3f1f1; color: #005555; padding: 8px 14px; border-radius: 9px; }
```

Left: a list of facts. Right: a sentence. *When? What? With whom? How much? Come in.* Look closely at which facts were put together in one line, and which one stands alone.

Why is the button on the right not solid? There will be twelve of these cards on the page. Twelve loud buttons are a fish market.

## Small helpers
```live
<p><span class="t">Python</span> <span class="t ok">Paid</span> <span class="t wait">Waiting</span> <span class="t no">Overdue</span></p>
<div class="al"><b>Two days left.</b> The form closes on Friday at 6 pm.</div>
<nav><a>Home</a><i>/</i><a>Courses</a><i>/</i><span>CSS from zero</span></nav>
%%
.t { display: inline-block; font-size: 0.8125rem; font-weight: 600; padding: 3px 10px; border-radius: 99px; background: #e9eff0; color: #344; margin-right: 4px; }
.ok { background: #dcf3e4; color: #14632f; } .wait { background: #fdf0d2; color: #7a4a00; } .no { background: #fbe3e1; color: #9b1c14; }
.al { background: #fdf6e3; border: 1px solid #eedfb4; border-radius: 12px; padding: 14px 16px; margin: 14px 0; }
nav { display: flex; gap: 8px; color: #5b6b6b; font-size: 0.9rem; } nav a { color: #006d6d; } nav span { color: #172323; }
```

**Badges**: a pale ground and a dark letter of the *same* hue. Never full colour with white, otherwise every badge screams. And always a word, not only a colour.

**Alerts** stand where the thing happens. **Breadcrumbs** only help when there are three levels or more. The last one is where you are, so it isn't a link.

## The rule of the nested corner, once more
You've had it: inner corner = outer corner minus gap. Look at a card with a button in it, and you'll see it's wrong on half of the pages in the world. It's a small thing. But taste is nothing else than a hundred small things that are right.

::: mistake
Copying a beautiful button from one page and a beautiful card from another. Each is good alone. Together they're two people talking in different languages. Decide *your* height, *your* corner, *your* grey, and dress everything in it.
:::

### A "stupid" question: may I just take shadcn/ui or another library?
Of course. But only when you can say *why* its button is good. Otherwise you'll change one number, and it falls apart, and you don't see it.

## Check yourself
::: ask Name the six states of a button.
Normal, hover, pressed, focus, off, busy.
:::
::: ask Why does only one button on a screen get the solid colour?
It shows what most people should do next. Two solid ones, and they have to think again.
:::
::: ask How do you design a badge that doesn't scream?
Pale ground, dark text of the same hue, small and bold, with a word that says it.
:::
::: ask Interview: what makes a component reusable?
It has clear variants and states, takes its colours and sizes from tokens, has no outer margin of its own, and works with long texts and in narrow places.
:::
::: try Build your own set: button in four kinds and six states, field in four states, card, badge. All on one page.
This page is worth gold. Every new project begins with it, and you'll keep improving it for years.
:::

::: remember
What am I? What happens? Did it work? One loud button. All states. And everything in the same clothes.
:::
