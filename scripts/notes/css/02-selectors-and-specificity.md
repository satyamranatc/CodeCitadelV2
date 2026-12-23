# Selectors
part: Stage 1: Foundations
> Point at exactly the element you mean: by name, class, place in the family, or attribute.
---
A teacher comes into a noisy room. "Quiet, everybody!" Then: "The second row, please stand up." Then: "Asha, come to the front." Three sentences, each of them hits exactly the right people. Before you can change something, you must be able to call it. That's what this chapter is about.

## Who is meant?
```live
<h2>Batches</h2>
<p class="open">Python, 4 seats</p>
<p class="open late">Java, 9 pm</p>
<p id="full">Web, full</p>
%%
p { margin: 6px 0; }
.open { color: #0b7050; }
.late { font-weight: 700; }
#full { color: #8a969b; text-decoration: line-through; }
```

| Selector | Meaning |
|---|---|
| `p` | Every paragraph |
| `.open` | Everything with this class |
| `#full` | The one element with this id |
| `*` | Everything |
| `h1, h2, h3` | Any of these |
| `p.open` | A paragraph that *also* has this class. No space! |

::: class
`p` is calling "Student!" in the corridor. `.evening` is "Evening batch!". `#asha` is a name. In daily work you call the batch: use **classes** for nearly everything.
:::

## By family
```live
<div class="menu">
  <a>Direct child</a>
  <p><a>Grandchild</a></p>
</div>
<p>First after the box</p>
<p>Second after the box</p>
%%
.menu a { color: #006666; }
.menu > a { font-weight: 700; }
.menu + p { background: #e3f1f1; }
.menu ~ p { border-left: 4px solid #008080; padding-left: 8px; }
```

| Written | Read it as |
|---|---|
| `.menu a` | Every `a` anywhere inside `.menu` |
| `.menu > a` | Only direct children |
| `.menu + p` | The one `p` right after it |
| `.menu ~ p` | All `p` after it, with the same parent |

The space is a real sign and means "somewhere inside". `.card.big` is one element with both classes. `.card .big` is a `.big` inside a `.card`. One space, two worlds.

## By attribute
```live
<a href="https://example.com">Another website</a><br>
<a href="/fees.pdf">Fee list</a><br>
<a href="#top">Top</a>
%%
a[href^="https"] { color: #9a3412; }
a[href$=".pdf"]::after { content: " (PDF)"; color: #5b6b73; }
a[href="#top"] { color: #006666; }
```

| Written | True when the value |
|---|---|
| `[disabled]` | is there at all |
| `[type="email"]` | is exactly this |
| `[href^="https"]` | begins with this |
| `[href$=".pdf"]` | ends with this |
| `[href*="amazon"]` | contains this |

## Names you still understand in May
| Not so good | Better | Because |
|---|---|---|
| `.red` | `.error` | Tomorrow the error is orange |
| `.left-box` | `.sidebar` | On the phone it stands on top |
| `.div2` | `.price` | Nobody knows what div2 was |

Name the *job*, not the look. Small letters, with hyphens: `.course-card`.

::: mistake
Long chains like `body div.main ul li a.link`. They break when you move the HTML, and nothing beats them later. If you need more than two steps, the element needs a class.
:::

### A "stupid" question: why does nothing happen when I write .open in the HTML too?
In the HTML there's no dot: `class="open"`. The dot in the CSS means "I'm talking about a class". It's like @ in a chat: you use it to call somebody, but it isn't part of their name.

## Check yourself
::: ask What is the difference between .a.b, .a .b and .a, .b?
An element with both classes. A `.b` inside an `.a`. Everything that has one or the other.
:::
::: ask You want only the direct children of a list. What do you write?
`.list > li`.
:::
::: ask Why hardly any ids in CSS?
An id is unique and very strong. You can't use it twice, and it's hard to override. Keep ids for links and labels.
:::
::: ask Interview: which way does the browser read .menu a?
From right to left: first every `a`, then it looks whether it has a `.menu` above it. In practice you needn't worry about the speed.
:::
::: try Make every link to another website look different, without touching the HTML.
`a[href^="http"]`. If your own full address is also caught, exclude it with `:not([href*="yoursite.com"])`.
:::

::: remember
Classes for nearly everything. Name the job. A space means "somewhere inside".
:::
