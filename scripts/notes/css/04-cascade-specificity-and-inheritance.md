# Cascade and Specificity
part: Stage 1: Foundations
> Two rules want the same thing. Who wins, and why your line is sometimes ignored.
---
Mother says: be home at nine. Father says: ten. Grandfather says: he can stay as long as he likes. When do you have to be home? You know the answer, because in your family there's an order. CSS is a family with a lot of opinions too. Learn the order, and the arguments stop.

## The most common question of all
"I wrote `color: red`. Why is it blue?" Because another rule won. The C in CSS stands for *cascade*: a waterfall of rules, and at the bottom exactly one value arrives.

```live
<p class="note" id="fees">What colour am I?</p>
%%
p { color: crimson; }
#fees { color: #006666; }
.note { color: orange; }
```

The last line says orange. And yet it's teal. Let's look at the referee.

## Four questions, in this order
@art flow
{"items":[["1. Is one of them !important?","It beats all normal ones"],["2. Do they stand in layers?","A later @layer beats an earlier one. Rules without a layer beat both"],["3. Which selector is stronger?","This is specificity, see below"],["4. Which one comes later?","Only now does the order in the file count"]]}
The first question with a clear answer decides. The others aren't asked any more.
@end

An inline `style="..."` comes in between: it beats every normal rule in your file, whatever its selector.

## Counting strength
Count three things, and write them side by side:

| | ids | classes, attributes, `:hover` | elements |
|---|---|---|---|
| `p` | 0 | 0 | 1 |
| `.note` | 0 | 1 | 0 |
| `nav a:hover` | 0 | 1 | 2 |
| `.menu .item.now` | 0 | 3 | 0 |
| `#fees` | 1 | 0 | 0 |

Compare from the left. One id beats a hundred classes. One class beats a hundred elements. It isn't a number with carrying over: 0-11-0 is still weaker than 1-0-0.

`:not()`, `:is()` and `:has()` count as much as the strongest thing in their brackets. `:where()` always counts zero.

::: class
It's like a school. The head beats every teacher, a teacher beats every class monitor. A hundred monitors together still can't overrule one teacher. And between two of the same rank, the one who speaks last wins.
:::

## Inheritance: like mother, like daughter
```live
<div class="box">
  Text in the box
  <p>A paragraph, <a href="#x">a link</a></p>
</div>
%%
.box { color: #9a3412; font-size: 1.1rem; border: 2px solid #e0a58a; padding: 12px; }
```

The paragraph got the colour and the size, but not the border. That's intended:

| Passed on to children | Not passed on |
|---|---|
| `color`, `font-*`, `line-height`, `text-align`, `letter-spacing`, `list-style`, `cursor` | `margin`, `padding`, `border`, `background`, `width`, `display`, `position` |

Rule of thumb: what concerns *text* is inherited. What concerns the *box* isn't.

The link stayed blue. An inherited value is weaker than any rule that hits the element itself, and the browser's own stylesheet has one for links. Say `a { color: inherit }`, and it takes the colour of its parent.

Buttons and inputs don't take your font by themselves. So nearly every project starts with `button, input, select, textarea { font: inherit; }`.

## Four words that work everywhere
| Value | It says |
|---|---|
| `inherit` | Take it from the parent |
| `initial` | The value from the CSS standard, not from the browser |
| `unset` | Inherit if that's normal here, otherwise initial |
| `revert` | Back to what the browser would do |

## !important
It ends the argument. And then the next person needs `!important` too, and the next one. After a year nothing can be changed any more.

Allowed for: helper classes such as `.hidden { display: none !important; }`, and to beat foreign code you can't change. Otherwise find out *why* you lose. F12 shows it: the loser is crossed out, the winner stands above it.

## @layer: say who's stronger, once
```live
<button class="plain" id="big-id">Layers decide</button>
%%
@layer base, components, helpers;
@layer base { #big-id { background: crimson; color: white; } }
@layer components { .plain { background: #006666; color: white; border: 0; padding: 12px 18px; border-radius: 8px; } }
```

The id loses! `base` was named first, so it's the weakest layer, and what's in it doesn't matter. With layers you decide the order in the first line and stop counting ids. Tailwind works like this too.

::: mistake
Making the selector longer and longer until it wins: `body .page .card .title`. You win today, and next week you need one more word. Make the *other* one weaker.
:::

### A "stupid" question: can't I just write !important everywhere and have peace?
For about a week. Then there are two of them, and you're back at the beginning, only louder. Peace comes from knowing *why* somebody wins.

## Check yourself
::: ask Which wins: .card p or p.big?
Both have one class and one element, so they're equal. The one further down in the file wins.
:::
::: ask Why isn't a border inherited?
Because then every child would have a frame. Only things about text are passed on.
:::
::: ask A rule isn't used. What are the first two steps?
F12, click the element, look at *Styles*. Is the line there but crossed out? Then a stronger one wins. Is it not there at all? Then the selector doesn't fit.
:::
::: ask Interview: how is specificity calculated?
Three columns: ids, then classes with attributes and pseudo-classes, then elements with pseudo-elements. They're compared from left to right. When equal, the later rule wins. Layers and `!important` are decided before.
:::
::: try In the first example, make the text orange in three different ways.
Write `p.note#fees`, or `:where(#fees)` for the other rule, or put the id rule into a layer. The second and third are the clean ones.
:::

::: remember
Important, layer, strength, order. Text is inherited, boxes aren't. And don't win by shouting louder.
:::
