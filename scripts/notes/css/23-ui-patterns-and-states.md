# Patterns: Menus, Tabs, Empty and Loading
part: Stage 4: Design taste
> What comes between the finished screens: waiting, nothing there yet, something went wrong.
---
## The restaurant when it isn't full
Every designer draws the restaurant on Saturday evening: all tables taken, candles, laughter. But you open the door on Tuesday at five. No guest, no music, and nobody comes. *That* is the first impression.

A new student opens your app. No courses, no messages, no marks. An empty white page. Most pages you build will be seen like this first. So we design Tuesday.

## Empty states
```live
<div class="a">No data found.</div>
<div class="b"><h4>No homework yet</h4><p>When your teacher gives some, you'll find it here. Until then you can practise.</p><b>Try a small problem</b></div>
%%
body { display: grid; gap: 14px; }
div { border: 1px solid #dfe7e8; border-radius: 16px; }
.a { padding: 12px; }
.b { padding: 32px 24px; text-align: center; background: #f7fafa; }
h4 { margin: 0 0 4px; font-size: 1.15rem; } p { margin: 0 auto 18px; color: #5b6b6b; max-width: 34ch; }
b { display: inline-block; background: #006d6d; color: white; padding: 10px 18px; border-radius: 10px; }
```

A good empty state says three things: **what** will be here, **why** it isn't yet, and **what you can do now**.

## Loading states
| It takes | Show |
|---|---|
| Less than a second | Nothing. A flash is worse than a pause |
| One to a few seconds | A skeleton, or a spinner in the button |
| Longer | What's happening right now, and how far it is |

```live
<article aria-busy="true"><i class="img"></i><i class="l"></i><i class="l short"></i></article>
%%
article { max-width: 240px; border: 1px solid #dfe7e8; border-radius: 16px; padding: 14px; display: grid; gap: 10px; }
i { background: linear-gradient(90deg, #e8eff0 40%, #f5f9f9 50%, #e8eff0 60%) 0 0 / 250% 100%; animation: shine 1.6s linear infinite; border-radius: 8px; }
.img { height: 100px; border-radius: 10px; } .l { height: 14px; } .short { width: 55%; }
@keyframes shine { from { background-position: 100% 0; } to { background-position: 0 0; } }
@media (prefers-reduced-motion: reduce) { i { animation: none; } }
```

A **skeleton** has the same shape as what's coming. So nothing jumps when it arrives, and the wait feels shorter. A skeleton that looks completely different from the page is only a grey lie.

## When something goes wrong
| Bad | Good |
|---|---|
| `Error 500` | We couldn't save this. Your text is still here. Try again. |
| `Invalid input` | The PIN code needs 6 digits. |
| `Oops!!! :(` | You're offline. We'll send it as soon as you're back. |

What happened, what's with my work, what now. No jokes when somebody has just lost something. And never blame the person.

## The navigation bar
```live
<header><b>prime</b><nav><a class="now" aria-current="page">Courses</a><a>Notes</a><a>Fees</a></nav><button>Log in</button></header>
%%
header { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; padding: 10px 16px; border-bottom: 1px solid #e3eaeb; }
header b { font-size: 1.2rem; letter-spacing: -0.02em; }
nav { display: flex; gap: 4px; }
a { padding: 8px 12px; border-radius: 9px; color: #51646a; font-weight: 500; }
.now { background: #eaf3f3; color: #005555; }
button { margin-left: auto; font: inherit; font-weight: 600; background: #172323; color: white; border: 0; border-radius: 9px; padding: 9px 16px; }
```

A navigation answers "Where am I?" first and "Where can I go?" second. So the current place has to be clear. More than about seven entries, and nobody reads them.

## Tabs and accordions
```live
<div class="tabs"><input type="radio" name="t" id="t1" checked><label for="t1">Overview</label><input type="radio" name="t" id="t2"><label for="t2">Teachers</label>
<section class="p1">Twelve weeks, two projects.</section><section class="p2">Meera and Imran.</section></div>
%%
.tabs { display: flex; flex-wrap: wrap; }
input { position: absolute; opacity: 0; }
label { padding: 10px 16px; border-bottom: 2px solid transparent; color: #5b6b6b; cursor: pointer; font-weight: 500; }
input:checked + label { border-color: #006d6d; color: #172323; }
input:focus-visible + label { outline: 3px solid #7fc4c4; border-radius: 6px; }
section { order: 1; width: 100%; border-top: 1px solid #dfe7e8; padding: 16px 0 0; display: none; }
#t1:checked ~ .p1, #t2:checked ~ .p2 { display: block; }
```

This shows how much the browser can do with radio buttons alone. In a real app, use tested tabs with `role="tablist"`, so that screen readers announce them properly.

**Tabs**: a few views of the *same* thing, only one is needed at a time. If people must compare, don't use tabs. **Accordion**: many questions, everybody needs only two of them.

## Menu, tooltip, dialog, toast
| Pattern | It says | Careful |
|---|---|---|
| Dropdown | "More of this, if you like" | Not for two choices. Show them |
| Tooltip | "This icon means: archive" | Never anything important. Phones have no hover |
| Dialog | "Stop. I need an answer first" | Rarely. It interrupts |
| Toast | "Done. Go on" | Leaves by itself, so never for errors |

```live h=215
<div class="toast" role="status"><span>Homework sent</span><button>Undo</button></div>
%%
body { background: linear-gradient(#f3f7f7, #e6eeee); min-height: 180px; }
.toast { position: fixed; left: 50%; bottom: 20px; translate: -50% 0; display: flex; gap: 16px; align-items: center; background: #172323; color: white; padding: 12px 12px 12px 18px; border-radius: 12px; box-shadow: 0 12px 32px rgb(10 30 30 / 0.25); white-space: nowrap; }
button { font: inherit; font-weight: 600; color: #8fd6d6; background: none; border: 0; padding: 6px 10px; cursor: pointer; }
```

"Undo" is nearly always better than "Are you sure?". People press *Yes* without reading. But everyone sees a mistake one second *after* it.

## Pagination or endless?
**Pages** when people search for something and want to come back: "it was on page 3". **"Show more"** for lists you wander through. **Endless scrolling** only where nobody has a goal. It also hides the footer for ever: you see it coming, and it runs away.

::: mistake
A pop-up on arrival: "Subscribe to our newsletter!" Somebody walks into your shop, and before they've seen a single shelf, you hold a form under their nose. They came for something. Let them find it first.
:::

### A "stupid" question: do I really have to design all of this?
Yes. For every screen ask five times: what if it's empty? Loading? Broken? Has one entry? Has ten thousand? The normal case is one of five. Isi se pata chalta hai who has really built something before.

## Check yourself
::: ask What three things does a good empty state say?
What will be here, why it isn't yet, and what I can do now.
:::
::: ask Why is an error message in a toast a bad idea?
It disappears before it's been read, and then nobody knows what to do.
:::
::: ask When tabs, when an accordion?
Tabs for a few views of one thing. An accordion for many questions, of which each person needs a few.
:::
::: ask Interview: skeleton or spinner?
A skeleton when I know the shape of what's coming, because nothing jumps. A spinner for a small action, such as in a button. Under a second: nothing.
:::
::: try Take one screen of your project, and draw its other four: empty, loading, error, far too much.
On paper, ten minutes. You'll find at least one thing you'd never thought of.
:::

::: remember
Design Tuesday at five. Empty, loading, broken, one, ten thousand. Undo is better than "Are you sure?"
:::
