# Design Fundamentals
part: Stage 4: Design taste
> Why one page looks professional and another doesn't: thirteen words for what your eye already knows.
---
## You already have taste
Two sweet shops, side by side. In one, everything lies on everything, six colours on the board, prices on torn paper. In the other: a clean glass, four sweets, one lamp. You've never studied design, and still you know in one second which one is more expensive.

So your eye can do it already. What's missing is *words* for what it sees. Without words you say "somehow it doesn't look good". With words you say "the heading and the text are too similar", and then you know which line to change.

This stage isn't about CSS. It's about seeing. In each example, look first. Decide: A or B? Then say **why**, aloud. Only then read on.

## Hierarchy: what should I see first?
```live
<div class="a"><p>Python course</p><p>12 weeks in the evening</p><p>₹1,500 a month</p><p>Book a free class</p></div>
<div class="b"><small>12 weeks in the evening</small><h3>Python course</h3><p>₹1,500 a month</p><a>Book a free class</a></div>
%%
body { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
div { border: 1px solid #dfe7e8; border-radius: 14px; padding: 16px; }
.a p { margin: 0 0 6px; }
.b small { color: #5b6b73; }
h3 { margin: 2px 0 8px; font-size: 1.35rem; line-height: 1.15; }
.b p { margin: 0 0 14px; color: #45565c; }
a { display: block; text-align: center; background: #006666; color: white; padding: 10px; border-radius: 10px; font-weight: 600; }
```

The same words. On the left everybody speaks at the same volume. On the right one voice begins, then the next.

**Hierarchy** means: the eye needs an order. You make it with size, weight, colour and room. And the most important trick is the other way round: don't make the important thing louder, make the unimportant quieter.

Test: half close your eyes until everything is blurred. What do you still see? *That* is your hierarchy, whatever you intended.

## Proximity: who belongs to whom?
```live
<div class="a"><h4>Morning</h4><p>7 to 9, Room 1</p><h4>Evening</h4><p>6 to 8, Room 2</p></div>
<div class="b"><h4>Morning</h4><p>7 to 9, Room 1</p><h4>Evening</h4><p>6 to 8, Room 2</p></div>
%%
body { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
div { border: 1px solid #dfe7e8; border-radius: 14px; padding: 16px; }
h4, p { margin: 0; }
.a > * + * { margin-top: 14px; }
.b h4 + p { margin-top: 2px; }
.b p + h4 { margin-top: 24px; }
```

On the left there are four lines. On the right there are *two things*. Nobody drew a border. The room alone said it.

::: class
At a wedding, look at who stands with whom. You don't need name tags to know the families. The distance tells you. That's why the gap *inside* a group must always be smaller than the gap *between* groups.
:::

If you remember one rule from this whole stage, take this one.

## Alignment: invisible lines
```live
<div class="a"><h4>Meera Nair</h4><p>Teaches React and has a cat.</p><b>Write to me</b></div>
<div class="b"><h4>Meera Nair</h4><p>Teaches React and has a cat.</p><b>Write to me</b></div>
%%
body { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
div { border: 1px solid #dfe7e8; border-radius: 14px; padding: 16px; }
h4, p { margin: 0 0 8px; }
b { color: #006666; }
.a h4 { text-align: center; } .a p { padding-left: 10px; } .a b { display: block; text-align: right; }
```

Put a ruler on the left edge of the right card: everything touches it. The eye loves such lines, it slides along them.

A beginner centres everything, because the middle feels safe. But in centred text every line begins somewhere else, and the eye has to search each time. Centre short things: a headline, a number. Text of more than two lines starts at the left.

## Contrast: different, or the same. Never almost
```live
<div class="a"><h4>Fees and dates</h4><p>The new batch starts in January.</p></div>
<div class="b"><h4>Fees and dates</h4><p>The new batch starts in January.</p></div>
%%
body { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
div { border: 1px solid #dfe7e8; border-radius: 14px; padding: 16px; }
h4, p { margin: 0 0 6px; }
.a h4 { font-size: 1.1rem; font-weight: 500; }
.b h4 { font-size: 1.5rem; font-weight: 700; line-height: 1.15; }
.b p { color: #5b6b73; }
```

On the left, the heading is a *little* larger. It looks like a mistake. On the right it's clearly a decision. Two sizes of 17 and 16 pixels are an accident. 24 and 16 are an intention.

## Whitespace: room is not waste
```live
<div class="a"><h4>Trek to Patalpani</h4><p>Sunday at six. Bring water, a jacket and good shoes.</p></div>
<div class="b"><h4>Trek to Patalpani</h4><p>Sunday at six. Bring water, a jacket and good shoes.</p></div>
%%
body { display: grid; gap: 14px; }
div { border: 1px solid #dfe7e8; border-radius: 14px; }
h4, p { margin: 0; }
.a { padding: 4px 6px; line-height: 1.15; }
.b { padding: 24px; line-height: 1.55; }
.b p { margin-top: 6px; max-width: 34ch; color: #45565c; }
```

"There's still room, let's put something in." Every client says that. But a ring in a shop window lies alone on black velvet, and not in a heap with forty others. **The room says how valuable the thing is.**

You'll feel that it's too much. Leave it for one night. In the morning it's usually right.

## Balance: does it tip over?
Imagine the page on a needle. A large picture on the left is heavy. Dark is heavier than light, a strong colour heavier than grey. If everything heavy is on one side, it tips.

It doesn't have to be symmetrical. A large quiet area balances a small strong button, as a child far out on the seesaw balances the father near the middle.

## Repetition and consistency
One radius. One shadow. One kind of button. One grey for secondary text. Everything that's the *same* must look the same, and what looks different must *be* different.

When a page has buttons with corners of 4, 8, 10 and 12 pixels, no visitor can say what's wrong. But everybody feels: this was made in a hurry. And they ask themselves whether the payment was made in a hurry too.

## Proportion, rhythm and density
- **Proportion**: how sizes relate. A headline of 48 with text of 16 is a clear ratio, 3 to 1.
- **Rhythm**: the same gaps, again and again, like the beat of a tabla. The next chapter is about it.
- **Density**: how much stands on the area. A trading app may be dense, because its people look at it for eight hours. A page that wants to convince somebody in five seconds may not. Ask: how often does this person come, and what for?

## Focal point: one star per scene
In a film, not everybody can be the hero. Every screen has **one** place where the eye should land. One solid button. All others are quieter:

```live
<div class="a"><b>Save</b><b>Cancel</b><b>Delete</b></div>
<div class="b"><b class="go">Save</b><b class="mid">Cancel</b><b class="no">Delete</b></div>
%%
div { display: flex; gap: 10px; align-items: center; margin-bottom: 14px; }
b { padding: 10px 18px; border-radius: 10px; font-weight: 600; }
.a b { background: #006666; color: white; }
.go { background: #006666; color: white; }
.mid { border: 1px solid #b9c8cc; }
.no { color: #b3261e; margin-left: auto; }
```

In the first row you have to *read* to decide. In the second your finger already knows.

## Gestalt: the brain tidies up
A hundred years ago, psychologists in Germany asked how people see groups. Their findings are in every interface:

| Law | Your brain says |
|---|---|
| Proximity | What's near belongs together |
| Similarity | What looks alike does the same |
| Common region | What's in one box belongs together |
| Continuity | What stands on one line goes on |
| Closure | An almost closed circle is a circle |
| Figure and ground | One thing is in front, the rest is background |

*Similarity* explains why a blue word that isn't a link makes people angry. It looked like one.

::: mistake
Using all tools at once: bold *and* red *and* large *and* in capitals *and* with a border. That's somebody shouting with a megaphone beside your ear. One difference is enough, sometimes two.
:::

### A "stupid" question: isn't taste just personal?
Whether you like green is personal. Whether you can find the price isn't. Nine tenths of what we call "good design" is helping people to see faster. Only the last tenth is style.

## Check yourself
::: ask What is the first thing to try when two things don't look as if they belong together?
Move them closer, and everything else further away. No line, no box.
:::
::: ask How do you make something important without making it larger?
Make everything around it quieter: smaller, greyer, more room.
:::
::: ask Why does a heading of 17px over text of 16px look wrong?
The difference is too small. It looks like a mistake and not like a decision.
:::
::: ask Interview: how do you create visual hierarchy?
I decide first what must be seen first, second and third. Then I use size, weight, colour and spacing, and I make the less important things quieter. I check it by blurring the screen.
:::
::: try Take a screenshot of any page and write numbers on it: 1, 2, 3, in the order your eye goes.
Then ask: is that the order the shop wanted? Do this once a day for two weeks. It takes a minute, and after that you can't stop seeing it.
:::

::: remember
Near belongs together. Different or the same, never almost. One star per scene. And the room says what it's worth.
:::
