# Positioning
part: Stage 2: Layout engineering
> Lift something out of its place: badges, sticky headers, and why z-index 9999 sometimes loses.
---
## The red dot on the bell
You know the little red dot with a number on WhatsApp. It isn't beside the icon and not below it. It lies *on* it, at the corner. Normal flow can't do that: there everyone has a seat of their own.

So we need a way to say: **you, get up, and sit there.** That's `position`.

```live
<button class="bell">Messages<span>3</span></button>
%%
.bell { position: relative; font: inherit; padding: 12px 18px; border: 1px solid #cfdadd; border-radius: 12px; background: white; }
.bell span { position: absolute; top: -8px; right: -8px; min-width: 22px; height: 22px; border-radius: 99px; background: #c62828; color: white; font-size: 0.8rem; line-height: 22px; }
```

Two lines do the trick. The button says `relative`: "measure from me". The dot says `absolute`: "I sit at your corner". Yeh jodi yaad rakho, you'll use it every week.

## The five
| Value | Its old seat | Measured from | For |
|---|---|---|---|
| `static` | Keeps it | - | Everything. The default |
| `relative` | Stays reserved | Itself | Being the anchor for others |
| `absolute` | Given away | The nearest positioned ancestor | Badges, icons on a card |
| `fixed` | Given away | The window | A chat button in the corner |
| `sticky` | Keeps it | Flows, then sticks | Headings, table heads |

`relative` alone pushes something from its place without the others noticing. You rarely need that. Its real job is to be the anchor.

## Who is my anchor?
An absolute element climbs up the family: parent, grandparent, great-grandparent. It stops at the first one whose `position` isn't `static`. If nobody answers, it takes the whole page.

::: class
A child is lost at the fair and shouts "I'm three steps left of my mother!" If the mother doesn't raise her hand, the child measures from the entrance gate. `position: relative` is the mother raising her hand.
:::

```live h=235
<div class="card"><p>No anchor</p><b>New</b></div>
<div class="card yes"><p>With anchor</p><b>New</b></div>
%%
.card { border: 1px solid #cfdadd; border-radius: 12px; padding: 16px; margin-bottom: 16px; background: white; }
b { position: absolute; top: 8px; right: 8px; background: #006666; color: white; padding: 2px 10px; border-radius: 99px; font-size: 0.8rem; }
.yes { position: relative; }
```

The first "New" flew to the corner of the page. Nobody raised a hand.

`inset: 0` is short for top, right, bottom and left all zero: it covers the anchor completely. Good for a dark layer over a picture.

## Sticky: normal, then glued
Scroll in this box:

```live h=220
<h4>Morning</h4><p>Asha</p><p>Ravi</p><p>Meera</p><p>Kabir</p>
<h4>Evening</h4><p>Zoya</p><p>Imran</p><p>Tara</p><p>Dev</p><p>Nita</p><p>Om</p>
%%
body { margin: 0; }
h4 { position: sticky; top: 0; margin: 0; padding: 10px 16px; background: #006666; color: white; }
p { margin: 0; padding: 12px 16px; border-bottom: 1px solid #e5ecee; }
```

When sticky doesn't stick, it's one of three things:

1. `top: 0` is missing. Where should it stick?
2. An ancestor has `overflow: hidden` or `auto`. Then it sticks in *that* box.
3. The parent isn't longer than the sticky element. It never leaves its parent, so there's no way to travel.

## z-index: who lies on top?
Papers on a desk. Without `z-index`, what comes later in the HTML lies on top. With it, the larger number wins, but only for elements that are positioned, or items of flex and grid.

And then this happens:

```live h=235
<div class="folder one"><i class="a">z-index 9999</i></div>
<div class="folder two">z-index 2</div>
%%
.folder { position: relative; width: 190px; height: 90px; border-radius: 12px; padding: 10px; box-sizing: border-box; }
.one { z-index: 1; background: #bfe0e0; }
.two { z-index: 2; background: #f6d9a8; margin: -34px 0 0 60px; }
.a { position: absolute; bottom: 6px; left: 60px; padding: 8px; background: #c62828; color: white; }
```

9999 loses against 2. How?

::: class
`.one` is a *folder*. The red paper lies on top inside its folder, that's what 9999 says. But the whole folder lies under the other one. A paper can't get out of its folder, whatever number you write on it.
:::

Such a folder is called a **stacking context**. It appears when an element has:

- `position` with a `z-index`, or `position: fixed` or `sticky`
- `opacity` smaller than 1
- `transform`, `filter`, `backdrop-filter`
- `isolation: isolate`, which does only this, on purpose

So don't raise the number. Find the folder, and lift the *folder*. Or use `dialog` and `popover`: they lie in the *top layer*, above every folder.

::: mistake
A war of numbers: 10, 100, 9999, 99999. Write down four steps for the whole project instead: `--z-sticky: 10; --z-menu: 20; --z-dialog: 30; --z-toast: 40`.
:::

### A "stupid" question: why does my fixed box scroll along?
Because one of its ancestors has `transform` or `filter`. Then "fixed" measures from there and not from the window. It took many a professional a whole afternoon to find that.

## Check yourself
::: ask What does position: relative on the card do for the badge?
It makes the card the anchor. The badge measures its `top` and `right` from there.
:::
::: ask Name two reasons why sticky doesn't work.
No `top`, or an ancestor with `overflow`. The third: the parent is too short.
:::
::: ask Why does z-index: 9999 sometimes lose?
The element is locked in a stacking context whose own z-index is lower.
:::
::: ask Interview: absolute or fixed?
Both leave the flow. `absolute` is measured from the nearest positioned ancestor and scrolls along with it. `fixed` is measured from the window and stays.
:::
::: try Build a course card with a picture, a "New" badge on it, and a heart in the other corner.
Card `relative`, badge and heart `absolute`. Then set `opacity: 0.9` on the card, and think about what has just appeared. A folder.
:::

::: remember
`relative` raises the hand, `absolute` sits at its corner. Sticky needs `top`. And a paper never leaves its folder.
:::
