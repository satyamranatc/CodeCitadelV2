# Spacing Systems
part: Stage 4: Design taste
> Eight numbers instead of a hundred guesses, and why spacing is the quickest way from amateur to professional.
---
## The page that was "somehow restless"
A student shows me a page. Good colours, good font, and still something is wrong. We press F12 and write down the gaps: 13, 17, 22, 15, 19, 25. "Why 17?" - "It looked okay."

It's like music where every beat is a little early or late. No single note is wrong. But you can't dance to it.

```live
<div class="a"><h4>Free class</h4><p>Every Saturday at four.</p><p>Bring a friend.</p><b>Book a seat</b></div>
<div class="b"><h4>Free class</h4><p>Every Saturday at four.</p><p>Bring a friend.</p><b>Book a seat</b></div>
%%
body { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; align-items: start; }
div { border: 1px solid #dfe7e8; border-radius: 14px; }
h4, p { margin: 0; }
b { display: block; background: #006666; color: white; text-align: center; border-radius: 8px; }
.a { padding: 11px 23px 7px 13px; }
.a h4 { margin-bottom: 15px; } .a p { margin-bottom: 9px; } .a b { padding: 5px; margin-top: 3px; }
.b { padding: 20px; }
.b h4 { margin-bottom: 4px; } .b p { color: #5b6b73; } .b b { padding: 10px; margin-top: 16px; }
```

## A ruler with only a few marks
Professionals don't choose from a hundred numbers. They have a short list, and everything comes from it:

```live
<ul><li style="width:4px"></li><li style="width:8px"></li><li style="width:12px"></li><li style="width:16px"></li><li style="width:24px"></li><li style="width:32px"></li><li style="width:48px"></li><li style="width:64px"></li><li style="width:96px"></li></ul>
%%
ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
li { height: 16px; background: #008080; border-radius: 3px; }
```

```css
:root {
  --s1: 4px;   --s2: 8px;   --s3: 12px;  --s4: 16px;  --s5: 24px;
  --s6: 32px;  --s7: 48px;  --s8: 64px;  --s9: 96px;
}
```

Everything is a multiple of 4. Why 4 and 8? They can be halved and doubled without fractions, and they stay sharp on every screen. But the exact numbers aren't the secret. The secret is that there are *few*.

Look at the steps: at first 4 apart, then 8, 16, 32. Between 4 and 8 you see a difference. Between 92 and 96 nobody does. So the steps grow with the size.

::: class
A tailor has buttons in five sizes, not in five hundred. It isn't a limit, it's a relief: "Is it 16 or 24?" is a question you can answer. "Is it 17 or 18?" isn't.
:::

## From the inside to the outside
Here comes the rule that solves nearly everything:

> The gap *inside* is always smaller than the gap *outside*.

@art nest
{"layers":[["Between sections","64 to 96"],["Between cards","24"],["Padding of the card","20 to 24"],["Heading to its text","4 to 8"]]}
From outside to inside it gets tighter. Every group holds together.
@end

```live
<section><h3>Batches</h3><p class="lead">Small groups, real teachers.</p><div class="row"><article><b>Morning</b><p>7 to 9</p></article><article><b>Evening</b><p>6 to 8</p></article></div></section>
%%
section { background: #f3f7f7; padding: 24px; border-radius: 16px; }
h3, p { margin: 0; }
h3 { font-size: 1.4rem; line-height: 1.2; }
.lead { color: #5b6b73; margin-top: 4px; }
.row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 24px; }
article { background: white; border-radius: 12px; padding: 16px; }
article p { color: #5b6b73; }
```

4 between heading and line. 16 inside the card. 24 to the next group. Can you see three groups, although there are only two borders?

A heading also belongs to what comes *after* it. So: much room above, little below. With most beginners it floats exactly in the middle and belongs to nobody.

## Padding: more at the sides than above
```live
<span class="a">Join</span> <span class="b">Join</span>
%%
span { display: inline-block; background: #006666; color: white; border-radius: 10px; font-weight: 600; margin-right: 12px; }
.a { padding: 12px; }
.b { padding: 10px 20px; }
```

Letters already have air above and below them, that's the line height. That's why equal padding looks too tall. For buttons, about half as much above as at the side.

## Vertical rhythm
In a text, all gaps should come from the same beat. This small trick does it, and it's famous under the name *the owl*:

```live
<div class="flow"><h3>Why we teach in the evening</h3><p>Most of our students work during the day. At six they're tired, but they come.</p><p>So the first ten minutes belong to tea.</p><h3>What you need</h3><p>A notebook. We have the rest.</p></div>
%%
.flow > * { margin: 0; }
.flow > * + * { margin-top: 14px; }
.flow > * + h3 { margin-top: 32px; }
h3 { line-height: 1.2; }
p { color: #334; max-width: 46ch; }
```

`* + *` says: everybody who has somebody before him. So there's no margin at the top and none at the bottom, only *between*. With a flex column, `gap` does the same.

Who owns the gap? **The parent.** A component with its own outer margin brings its own distance everywhere, wanted or not. A guest doesn't decide how far the chairs stand apart.

## The repair shop
A real exercise from my class. The rule: you may change **only spacing**. No colours, no sizes, no words.

```live
<main><h2>Our courses</h2><p>Choose what fits you.</p><div class="c"><h4>Python</h4><p>For everyone who starts from zero.</p><a>See details</a></div><div class="c"><h4>Web development</h4><p>From the first page to your own app.</p><a>See details</a></div></main>
%%
/* Before: all gaps are the same, and nothing has air. Repair it! */
h2, h4, p { margin: 6px 0; }
.c { border: 1px solid #dfe7e8; border-radius: 12px; padding: 6px; margin: 6px 0; }
a { color: #006666; font-weight: 600; }
```

Press *Change it yourself* and try for five minutes. Then compare:

```live
<main><h2>Our courses</h2><p>Choose what fits you.</p><div class="c"><h4>Python</h4><p>For everyone who starts from zero.</p><a>See details</a></div><div class="c"><h4>Web development</h4><p>From the first page to your own app.</p><a>See details</a></div></main>
%%
h2, h4, p { margin: 0; }
h2 { margin-bottom: 4px; }
main > p { margin-bottom: 32px; }
.c { border: 1px solid #dfe7e8; border-radius: 12px; padding: 20px 24px; }
.c + .c { margin-top: 16px; }
h4 { margin-bottom: 4px; }
.c p { margin-bottom: 16px; }
a { color: #006666; font-weight: 600; }
```

Not a single colour has changed. And now it looks like somebody made it on purpose.

::: mistake
Drawing a line or a box as soon as something looks messy. Lines are noise. Try more room first. In nine cases out of ten the line isn't needed any more.
:::

### A "stupid" question: how much is enough?
Begin with too much. Really too much, so that you laugh. Then take away until it fits. If you come from the other side, from too little, you always stop too early.

## Check yourself
::: ask Card padding is 24. What gap between heading and text would fit, and what gap between the cards?
Heading and text 4 to 8. Between the cards about 24. Inside smaller than outside.
:::
::: ask Why more room above a heading than below it?
It belongs to the text that follows. Nearness shows that.
:::
::: ask Why should a component not have its own outer margin?
It doesn't know where it will be used. The parent decides with `gap`.
:::
::: ask Interview: what is a spacing scale, and what is it good for?
A short list of allowed distances, often multiples of 4. It makes pages consistent, decisions quick, and a team independent of taste.
:::
::: try Take your oldest project, and round every gap to 4, 8, 12, 16, 24, 32, 48 or 64.
Nothing else. Make a picture before and after, and put them side by side.
:::

::: remember
Few numbers. Inside smaller than outside. More room above a heading than below. And start with too much.
:::
